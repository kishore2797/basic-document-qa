import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'

const API_BASE = '/api'

function App() {
  // State for file upload
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadMessage, setUploadMessage] = useState('')
  const [documents, setDocuments] = useState([])
  
  // State for chat
  const [question, setQuestion] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [querying, setQuerying] = useState(false)
  
  // State for app status
  const [status, setStatus] = useState(null)
  const [showSources, setShowSources] = useState(true)
  
  const chatEndRef = useRef(null)
  const fileInputRef = useRef(null)

  // Check backend health on mount
  useEffect(() => {
    checkHealth()
    loadDocuments()
  }, [])

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  const checkHealth = async () => {
    try {
      const response = await axios.get(`${API_BASE}/health`)
      setStatus(response.data)
    } catch (error) {
      setStatus({ error: 'Backend not connected' })
    }
  }

  const loadDocuments = async () => {
    try {
      const response = await axios.get(`${API_BASE}/documents`)
      setDocuments(response.data.documents || [])
    } catch (error) {
      console.error('Error loading documents:', error)
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.name.endsWith('.pdf') || file.name.endsWith('.txt')) {
        setSelectedFile(file)
        setUploadMessage('')
      } else {
        setUploadMessage('Only .pdf and .txt files are supported')
        setSelectedFile(null)
      }
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadMessage('Please select a file first')
      return
    }

    setUploading(true)
    setUploadMessage('')

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const response = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setUploadMessage(response.data.message)
      setSelectedFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      loadDocuments()
    } catch (error) {
      setUploadMessage(error.response?.data?.detail || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleQuery = async (e) => {
    e.preventDefault()
    if (!question.trim()) return

    const userQuestion = question.trim()
    setQuestion('')
    setQuerying(true)

    // Add user message immediately
    const newMessage = { type: 'user', content: userQuestion }
    setChatHistory(prev => [...prev, newMessage])

    try {
      const response = await axios.post(`${API_BASE}/query`, {
        question: userQuestion,
        top_k: 3
      })

      const botMessage = {
        type: 'bot',
        content: response.data.answer,
        sources: response.data.sources
      }
      setChatHistory(prev => [...prev, botMessage])
    } catch (error) {
      const errorMessage = {
        type: 'bot',
        content: `Error: ${error.response?.data?.detail || 'Query failed'}`,
        sources: []
      }
      setChatHistory(prev => [...prev, errorMessage])
    } finally {
      setQuerying(false)
    }
  }

  const clearDocuments = async () => {
    if (!confirm('Are you sure you want to clear all documents?')) return
    
    try {
      await axios.delete(`${API_BASE}/documents`)
      setDocuments([])
      setChatHistory([])
      setUploadMessage('All documents cleared')
    } catch (error) {
      setUploadMessage('Failed to clear documents')
    }
  }

  const handleSampleUpload = async () => {
    const sampleText = `Artificial Intelligence (AI) is a field of computer science focused on creating machines that can perform tasks requiring human intelligence. Machine Learning is a subset of AI that enables computers to learn from data without explicit programming.

Deep Learning uses neural networks with many layers to model complex patterns. Natural Language Processing allows computers to understand and generate human language.

RAG (Retrieval-Augmented Generation) combines information retrieval with text generation. It works by first finding relevant documents, then using them to generate accurate responses.

Vector databases store embeddings which are numerical representations of text. ChromaDB and FAISS are popular open-source vector databases for RAG applications.`
    
    const blob = new Blob([sampleText], { type: 'text/plain' })
    const file = new File([blob], 'sample_ai_doc.txt', { type: 'text/plain' })
    
    setSelectedFile(file)
    
    const formData = new FormData()
    formData.append('file', file)

    setUploading(true)
    try {
      const response = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setUploadMessage(response.data.message)
      loadDocuments()
    } catch (error) {
      setUploadMessage(error.response?.data?.detail || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <h1 style={styles.title}>📚 Basic Document Q&A</h1>
        <p style={styles.subtitle}>Learn RAG: Upload a document → Ask questions → See retrieved chunks</p>
        <div style={styles.status}>
          {status ? (
            <span style={status.status === 'healthy' ? styles.statusGood : styles.statusBad}>
              {status.status === 'healthy' ? '● Backend Connected' : '○ Backend Offline'}
            </span>
          ) : 'Checking status...'}
        </div>
      </header>

      <div style={styles.main}>
        {/* Left Panel - Upload */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>📤 Upload Document</h2>
          
          <div style={styles.uploadBox}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt"
              onChange={handleFileChange}
              style={styles.fileInput}
            />
            
            {selectedFile && (
              <div style={styles.fileInfo}>
                <strong>{selectedFile.name}</strong>
                <span style={styles.fileSize}>
                  ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            )}
            
            <button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              style={selectedFile && !uploading ? styles.button : styles.buttonDisabled}
            >
              {uploading ? 'Processing...' : 'Upload & Process'}
            </button>
            
            <button
              onClick={handleSampleUpload}
              disabled={uploading}
              style={styles.sampleButton}
            >
              📄 Load Sample Document
            </button>
            
            {uploadMessage && (
              <div style={uploadMessage.includes('Error') || uploadMessage.includes('failed') 
                ? styles.error : styles.success}>
                {uploadMessage}
              </div>
            )}
          </div>

          <h3 style={styles.subTitle}>📁 Uploaded Documents ({documents.length})</h3>
          
          {documents.length > 0 ? (
            <div style={styles.docList}>
              {documents.map((doc, idx) => (
                <div key={idx} style={styles.docItem}>
                  <span style={styles.docName}>{doc.filename}</span>
                  <span style={styles.docChunks}>{doc.chunk_count} chunks</span>
                </div>
              ))}
              <button onClick={clearDocuments} style={styles.clearButton}>
                🗑 Clear All
              </button>
            </div>
          ) : (
            <p style={styles.empty}>No documents uploaded yet</p>
          )}

          <div style={styles.helpBox}>
            <h4 style={styles.helpTitle}>💡 How RAG Works Here:</h4>
            <ol style={styles.helpList}>
              <li><strong>Upload:</strong> PDF/TXT files are loaded</li>
              <li><strong>Chunk:</strong> Documents split into 500-char chunks</li>
              <li><strong>Embed:</strong> Chunks converted to vectors using MiniLM</li>
              <li><strong>Store:</strong> Vectors saved to ChromaDB</li>
              <li><strong>Query:</strong> Your question is embedded and matched</li>
              <li><strong>Retrieve:</strong> Top 3 relevant chunks returned</li>
            </ol>
          </div>
        </div>

        {/* Right Panel - Chat */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>💬 Ask Questions</h2>
          
          <div style={styles.chatBox}>
            {chatHistory.length === 0 ? (
              <div style={styles.welcome}>
                <p>👋 Welcome! Upload a document and ask questions about it.</p>
                <p style={styles.hint}>Try: "What is this document about?"</p>
              </div>
            ) : (
              chatHistory.map((msg, idx) => (
                <div key={idx} style={msg.type === 'user' ? styles.userMsg : styles.botMsg}>
                  <div style={styles.msgHeader}>
                    {msg.type === 'user' ? '👤 You' : '🤖 Assistant'}
                  </div>
                  <div style={styles.msgContent}>
                    {msg.content.split('\n').map((line, i) => (
                      <p key={i} style={styles.msgLine}>{line}</p>
                    ))}
                  </div>
                  {msg.sources && msg.sources.length > 0 && showSources && (
                    <div style={styles.sources}>
                      <div style={styles.sourcesTitle}>📑 Sources:</div>
                      {msg.sources.map((src, i) => (
                        <div key={i} style={styles.sourceItem}>{src}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleQuery} style={styles.inputForm}>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={documents.length > 0 ? "Ask a question about your document..." : "Upload a document first..."}
              disabled={querying || documents.length === 0}
              style={styles.input}
            />
            <button
              type="submit"
              disabled={!question.trim() || querying || documents.length === 0}
              style={question.trim() && !querying ? styles.sendButton : styles.sendButtonDisabled}
            >
              {querying ? '...' : '➤'}
            </button>
          </form>

          <label style={styles.toggle}>
            <input
              type="checkbox"
              checked={showSources}
              onChange={(e) => setShowSources(e.target.checked)}
            />
            Show retrieved source chunks
          </label>
        </div>
      </div>
    </div>
  )
}

// Styles
const styles = {
  container: {
    minHeight: '100vh',
    padding: '20px',
  },
  header: {
    textAlign: 'center',
    marginBottom: '30px',
    color: 'white',
  },
  title: {
    fontSize: '2.5rem',
    marginBottom: '10px',
    textShadow: '2px 2px 4px rgba(0,0,0,0.2)',
  },
  subtitle: {
    fontSize: '1.1rem',
    opacity: 0.9,
    marginBottom: '10px',
  },
  status: {
    fontSize: '0.9rem',
  },
  statusGood: {
    color: '#90EE90',
    fontWeight: 'bold',
  },
  statusBad: {
    color: '#FFB6C1',
    fontWeight: 'bold',
  },
  main: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
    maxWidth: '1400px',
    margin: '0 auto',
  },
  panel: {
    background: 'white',
    borderRadius: '12px',
    padding: '25px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
    minHeight: '600px',
  },
  panelTitle: {
    marginBottom: '20px',
    color: '#333',
    borderBottom: '2px solid #667eea',
    paddingBottom: '10px',
  },
  subTitle: {
    marginTop: '25px',
    marginBottom: '15px',
    color: '#555',
  },
  uploadBox: {
    border: '2px dashed #667eea',
    borderRadius: '8px',
    padding: '20px',
    textAlign: 'center',
  },
  fileInput: {
    marginBottom: '15px',
  },
  fileInfo: {
    margin: '10px 0',
    color: '#333',
  },
  fileSize: {
    color: '#666',
    marginLeft: '10px',
    fontSize: '0.9rem',
  },
  button: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 'bold',
    transition: 'transform 0.2s',
  },
  buttonDisabled: {
    background: '#ccc',
    color: '#666',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '6px',
    cursor: 'not-allowed',
    fontSize: '1rem',
  },
  sampleButton: {
    background: '#48bb78',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    marginTop: '10px',
    display: 'block',
    width: '100%',
  },
  success: {
    marginTop: '15px',
    padding: '10px',
    background: '#d4edda',
    color: '#155724',
    borderRadius: '4px',
  },
  error: {
    marginTop: '15px',
    padding: '10px',
    background: '#f8d7da',
    color: '#721c24',
    borderRadius: '4px',
  },
  docList: {
    maxHeight: '200px',
    overflowY: 'auto',
  },
  docItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '10px',
    background: '#f8f9fa',
    marginBottom: '8px',
    borderRadius: '4px',
  },
  docName: {
    fontWeight: '500',
  },
  docChunks: {
    color: '#666',
    fontSize: '0.85rem',
  },
  clearButton: {
    background: '#e53e3e',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.85rem',
    marginTop: '10px',
    width: '100%',
  },
  empty: {
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: '20px',
  },
  helpBox: {
    marginTop: '25px',
    padding: '15px',
    background: '#f7fafc',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
  },
  helpTitle: {
    marginBottom: '10px',
    color: '#2d3748',
    fontSize: '0.95rem',
  },
  helpList: {
    paddingLeft: '20px',
    color: '#4a5568',
    fontSize: '0.85rem',
    lineHeight: '1.8',
  },
  chatBox: {
    height: '400px',
    overflowY: 'auto',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '15px',
    marginBottom: '15px',
    background: '#f7fafc',
  },
  welcome: {
    textAlign: 'center',
    color: '#666',
    padding: '50px 20px',
  },
  hint: {
    color: '#667eea',
    marginTop: '10px',
  },
  userMsg: {
    background: '#667eea',
    color: 'white',
    padding: '12px',
    borderRadius: '12px 12px 4px 12px',
    marginBottom: '15px',
    marginLeft: '20%',
    maxWidth: '80%',
    alignSelf: 'flex-end',
  },
  botMsg: {
    background: 'white',
    border: '1px solid #e2e8f0',
    padding: '12px',
    borderRadius: '12px 12px 12px 4px',
    marginBottom: '15px',
    marginRight: '20%',
    maxWidth: '80%',
  },
  msgHeader: {
    fontSize: '0.75rem',
    fontWeight: 'bold',
    marginBottom: '5px',
    opacity: 0.7,
  },
  msgContent: {
    fontSize: '0.95rem',
    lineHeight: '1.5',
  },
  msgLine: {
    marginBottom: '5px',
  },
  sources: {
    marginTop: '10px',
    paddingTop: '10px',
    borderTop: '1px dashed #cbd5e0',
    fontSize: '0.8rem',
  },
  sourcesTitle: {
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: '5px',
  },
  sourceItem: {
    padding: '5px',
    background: '#edf2f7',
    borderRadius: '4px',
    marginBottom: '5px',
    color: '#4a5568',
  },
  inputForm: {
    display: 'flex',
    gap: '10px',
  },
  input: {
    flex: 1,
    padding: '12px 16px',
    border: '2px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '1rem',
    outline: 'none',
  },
  sendButton: {
    background: '#667eea',
    color: 'white',
    border: 'none',
    padding: '12px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '1.2rem',
  },
  sendButtonDisabled: {
    background: '#cbd5e0',
    color: '#a0aec0',
    border: 'none',
    padding: '12px 20px',
    borderRadius: '8px',
    cursor: 'not-allowed',
    fontSize: '1.2rem',
  },
  toggle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '15px',
    fontSize: '0.9rem',
    color: '#666',
    cursor: 'pointer',
  },
}

export default App
