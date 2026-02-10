"""
Basic Document Q&A Backend
A lightweight full-stack RAG application for learning purposes.
Uses HuggingFace embeddings (free) and mock LLM responses for simplicity.
"""

import os
import uuid
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
import shutil
import tempfile

# Initialize FastAPI app
app = FastAPI(
    title="Basic Document Q&A",
    description="A simple RAG application for document question answering",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for embeddings and vector store
embeddings = None
vector_store = None

# Request/Response models
class QueryRequest(BaseModel):
    question: str
    top_k: int = 3

class QueryResponse(BaseModel):
    answer: str
    sources: List[str]

class UploadResponse(BaseModel):
    document_id: str
    filename: str
    chunks: int
    message: str

class DocumentInfo(BaseModel):
    document_id: str
    filename: str
    chunk_count: int

# Initialize embeddings on startup
@app.on_event("startup")
async def startup_event():
    global embeddings, vector_store
    
    # Initialize HuggingFace embeddings (free, runs locally, ~80MB)
    print("Loading embeddings model (sentence-transformers/all-MiniLM-L6-v2)...")
    embeddings = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2",
        model_kwargs={'device': 'cpu'},
        encode_kwargs={'normalize_embeddings': True}
    )
    
    # Initialize ChromaDB
    persist_directory = "./chroma_db"
    os.makedirs(persist_directory, exist_ok=True)
    
    vector_store = Chroma(
        persist_directory=persist_directory,
        embedding_function=embeddings,
        collection_name="documents"
    )
    
    print("✓ Backend ready!")

# Document processing function
def process_document(file_path: str, filename: str) -> int:
    """Load, split, and embed a document."""
    global vector_store
    
    # Load document based on file type
    if filename.lower().endswith('.pdf'):
        loader = PyPDFLoader(file_path)
    elif filename.lower().endswith('.txt'):
        loader = TextLoader(file_path)
    else:
        raise ValueError(f"Unsupported file type: {filename}")
    
    documents = loader.load()
    
    # Add metadata
    doc_id = str(uuid.uuid4())
    for doc in documents:
        doc.metadata['source'] = filename
        doc.metadata['document_id'] = doc_id
    
    # Split documents into chunks
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=50,
        length_function=len,
        separators=["\n\n", "\n", ". ", " ", ""]
    )
    chunks = text_splitter.split_documents(documents)
    
    # Add to vector store
    vector_store.add_documents(chunks)
    vector_store.persist()
    
    return len(chunks)

# API Endpoints
@app.post("/api/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile = File(...)):
    """Upload and process a document (PDF or TXT)."""
    
    # Validate file type
    allowed_extensions = {'.pdf', '.txt'}
    file_ext = os.path.splitext(file.filename)[1].lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400, 
            detail=f"Only {', '.join(allowed_extensions)} files are supported"
        )
    
    # Create temporary file
    temp_dir = tempfile.mkdtemp()
    temp_path = os.path.join(temp_dir, file.filename)
    
    try:
        # Save uploaded file
        with open(temp_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Process document
        chunk_count = process_document(temp_path, file.filename)
        document_id = str(uuid.uuid4())
        
        return UploadResponse(
            document_id=document_id,
            filename=file.filename,
            chunks=chunk_count,
            message=f"Successfully processed '{file.filename}' into {chunk_count} chunks"
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing document: {str(e)}")
    
    finally:
        # Cleanup
        shutil.rmtree(temp_dir, ignore_errors=True)

@app.post("/api/query", response_model=QueryResponse)
async def query_document(request: QueryRequest):
    """Query the document store with a question."""
    global vector_store
    
    if vector_store is None:
        raise HTTPException(status_code=500, detail="Vector store not initialized")
    
    try:
        # Retrieve relevant documents
        retriever = vector_store.as_retriever(search_kwargs={"k": request.top_k})
        docs = retriever.get_relevant_documents(request.question)
        
        if not docs:
            return QueryResponse(
                answer="No relevant documents found. Please upload a document first.",
                sources=[]
            )
        
        # Build answer from retrieved chunks (mock RAG - no LLM for simplicity)
        sources = []
        context_parts = []
        
        for i, doc in enumerate(docs):
            source_name = doc.metadata.get('source', 'Unknown')
            context_parts.append(f"[Source: {source_name}]\n{doc.page_content}")
            sources.append(f"{source_name}: {doc.page_content[:200]}...")
        
        # Simple response that shows retrieval worked
        answer = f"Based on the retrieved {len(docs)} relevant chunks:\n\n"
        answer += "\n\n---\n\n".join(context_parts)
        
        return QueryResponse(
            answer=answer,
            sources=sources
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error querying document: {str(e)}")

@app.get("/api/documents")
async def list_documents():
    """List all processed documents in the vector store."""
    global vector_store
    
    if vector_store is None:
        return {"documents": []}
    
    try:
        # Get all documents from ChromaDB
        results = vector_store._collection.get()
        
        # Group by source
        sources = {}
        for metadata in results.get('metadatas', []):
            if metadata and 'source' in metadata:
                source = metadata['source']
                sources[source] = sources.get(source, 0) + 1
        
        documents = [
            DocumentInfo(
                document_id=str(uuid.uuid4()),
                filename=filename,
                chunk_count=count
            )
            for filename, count in sources.items()
        ]
        
        return {"documents": [doc.dict() for doc in documents]}
        
    except Exception as e:
        return {"documents": [], "error": str(e)}

@app.delete("/api/documents")
async def clear_documents():
    """Clear all documents from the vector store."""
    global vector_store
    
    try:
        if vector_store:
            # Delete all documents
            vector_store.delete_collection()
            # Recreate empty collection
            vector_store = Chroma(
                persist_directory="./chroma_db",
                embedding_function=embeddings,
                collection_name="documents"
            )
        return {"message": "All documents cleared successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error clearing documents: {str(e)}")

@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "embeddings_loaded": embeddings is not None,
        "vector_store_ready": vector_store is not None
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
