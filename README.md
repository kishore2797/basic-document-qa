# Basic Document Q&A - RAG Learning Project

A full-stack RAG (Retrieval-Augmented Generation) application built from scratch for learning purposes.

## 🎯 What This Project Demonstrates

This project implements the core RAG pipeline:
1. **Document Loading** - PDF and TXT files
2. **Text Chunking** - Recursive character splitting (500 chars, 50 overlap)
3. **Embedding** - HuggingFace `all-MiniLM-L6-v2` (free, local)
4. **Vector Storage** - ChromaDB (persistent, local)
5. **Retrieval** - Similarity search with top-k results
6. **Generation** - Concatenated context response (LLM-free for simplicity)

## 🏗 Project Structure

```
basic-document-qa/
├── backend/
│   ├── main.py              # FastAPI backend with RAG pipeline
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── main.jsx        # React entry point
│   │   └── App.jsx         # Main UI component
│   ├── index.html          # HTML template
│   ├── package.json        # Node dependencies
│   └── vite.config.js      # Vite configuration
└── README.md               # This file
```

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+

### Step 1: Start the Backend

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the backend
python main.py
```

Backend will start on http://localhost:8000

The first run will download the embedding model (~80MB).

### Step 2: Start the Frontend

In a new terminal:

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend will start on http://localhost:3000

## 🎮 How to Use

1. **Upload a Document**: Drag & drop or select a PDF/TXT file
2. **Or Load Sample**: Click "Load Sample Document" to use built-in AI text
3. **Ask Questions**: Type questions about the uploaded content
4. **View Sources**: Toggle to see which chunks were retrieved

## 📚 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Check backend status |
| `/api/upload` | POST | Upload PDF/TXT file |
| `/api/query` | POST | Ask a question |
| `/api/documents` | GET | List uploaded documents |
| `/api/documents` | DELETE | Clear all documents |

## 🔧 Key Technologies

**Backend:**
- FastAPI - Web framework
- LangChain - Document processing, chunking, embeddings
- ChromaDB - Vector database
- HuggingFace Transformers - Local embeddings (no API key needed!)
- PyPDF - PDF parsing

**Frontend:**
- React 18 - UI framework
- Vite - Build tool
- Axios - HTTP client
- Pure CSS (no external UI libraries)

## 🧠 Learning Path

This project teaches:
- How text embedding works (converting text to vectors)
- Why chunking is necessary (context window limits)
- How vector similarity search works
- The basic RAG retrieval → context → response flow

## 📝 Next Steps (Project 2+)

To extend your learning:
1. **Add a real LLM** - Integrate OpenAI, Ollama, or local LLM
2. **Hybrid search** - Combine vector + keyword (BM25)
3. **Re-ranking** - Add cross-encoder for better results
4. **Multi-document** - Handle multiple files with metadata filtering
5. **Streaming responses** - Show chunks as they arrive

## 🐛 Troubleshooting

**Backend won't start?**
- Check Python 3.8+ is installed: `python --version`
- Ensure all dependencies installed: `pip list | grep -E "fastapi|langchain|chromadb"`

**Frontend won't connect?**
- Ensure backend is running on port 8000
- Check CORS is enabled in backend (default: allow all)

**Embeddings loading slowly?**
- First run downloads ~80MB model. Subsequent runs are fast.
- Model cached at `~/.cache/torch/sentence_transformers/`

## 📄 License

MIT License - Feel free to use for learning and building!
