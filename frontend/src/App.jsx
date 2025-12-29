import { useState, useEffect } from 'react'
import { Toaster, toast } from 'react-hot-toast'
import { 
  Play, 
  Upload, 
  Image as ImageIcon, 
  FileText, 
  Trash2, 
  Download,
  Eye,
  RefreshCw,
  Loader2,
  Search,
  FolderOpen,
  Edit,
  Copy
} from 'lucide-react'
import axios from 'axios'

const API_BASE = 'http://localhost:8000'

function App() {
  const [images, setImages] = useState([])
  const [outputs, setOutputs] = useState([])
  const [processing, setProcessing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [searchImage, setSearchImage] = useState('')
  const [searchOutput, setSearchOutput] = useState('')
  const [selectedImage, setSelectedImage] = useState(null)
  const [viewMode, setViewMode] = useState(null) // 'image' or 'docx'
  const [docxContent, setDocxContent] = useState('')
  const [editingDocx, setEditingDocx] = useState(null)
  const [extractImages, setExtractImages] = useState(false)

  useEffect(() => {
    fetchFiles()
  }, [])

  const fetchFiles = async () => {
    setLoading(true)
    try {
      const [imagesRes, outputsRes] = await Promise.all([
        axios.get(`${API_BASE}/images`),
        axios.get(`${API_BASE}/outputs`)
      ])
      setImages(imagesRes.data.images)
      setOutputs(outputsRes.data.outputs)
      toast.success('Files loaded')
    } catch (error) {
      toast.error('Failed to load files')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    const formData = new FormData()
    
    for (const file of files) {
      formData.append('file', file)
      try {
        await axios.post(`${API_BASE}/upload/image`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        toast.success(`Uploaded: ${file.name}`)
      } catch (error) {
        toast.error(`Failed: ${file.name}`)
      }
      formData.delete('file')
    }
    
    fetchFiles()
  }

  const handleProcess = async () => {
    if (images.length === 0) {
      toast.error('No images to process!')
      return
    }

    setProcessing(true)
    const mode = extractImages ? 'with images' : 'text only'
    const duration = extractImages ? images.length : Math.ceil(images.length / 4)
    toast.loading(`Processing ${images.length} images (${mode})...`, { duration: 5000 })
    
    try {
      const response = await axios.post(`${API_BASE}/process`, { extract_images: extractImages })
      toast.success(`Processed ${response.data.processed} images in ${response.data.batches} batches!`)
      fetchFiles()
    } catch (error) {
      toast.error('Processing failed: ' + error.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleDelete = async (filename, type) => {
    try {
      await axios.delete(`${API_BASE}/${type}/${filename}`)
      toast.success('Deleted successfully')
      fetchFiles()
    } catch (error) {
      toast.error('Delete failed')
    }
  }

  const handleDownload = async (filename, type) => {
    try {
      const response = await axios.get(`${API_BASE}/download/${type}/${filename}`, {
        responseType: 'blob'
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success('Downloaded!')
    } catch (error) {
      toast.error('Download failed')
    }
  }

  const handleView = (filename, type) => {
    setSelectedImage(filename)
    setViewMode(type)
    if (type === 'docx') {
      loadDocxContent(filename)
    }
  }

  const loadDocxContent = async (filename) => {
    try {
      const response = await axios.get(`${API_BASE}/read/output/${filename}`)
      setDocxContent(response.data.content)
      setEditingDocx(filename)
    } catch (error) {
      toast.error('Failed to load DOCX content')
    }
  }

  const saveDocxContent = async () => {
    try {
      await axios.post(`${API_BASE}/edit/output/${editingDocx}`, { content: docxContent })
      toast.success('DOCX saved successfully!')
      setViewMode(null)
      setEditingDocx(null)
      fetchFiles()
    } catch (error) {
      toast.error('Failed to save DOCX')
    }
  }

  const copyToClipboard = async (filename) => {
    try {
      const response = await axios.get(`${API_BASE}/read/output/${filename}`)
      await navigator.clipboard.writeText(response.data.content)
      toast.success('Copied to clipboard!')
    } catch (error) {
      toast.error('Failed to copy')
    }
  }

  const filteredImages = images.filter(img => 
    img.name.toLowerCase().includes(searchImage.toLowerCase())
  )

  const filteredOutputs = outputs.filter(out => 
    out.name.toLowerCase().includes(searchOutput.toLowerCase())
  )

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / 1048576).toFixed(1) + ' MB'
  }

  return (
    <div className="min-h-screen p-6">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Gemini Image Text Extractor
              </h1>
              <p className="text-gray-600 mt-1">Extract text from images using AI • 4 images per minute</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={fetchFiles}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <label className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                Upload Images
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
              <button
                onClick={handleProcess}
                disabled={processing || images.length === 0}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg font-semibold shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Run Extraction
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Status Bar */}
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-gray-600">API Connected</span>
              </div>
              <div className="text-gray-600">
                <span className="font-semibold">{images.length}</span> images ready
              </div>
              <div className="text-gray-600">
                <span className="font-semibold">{outputs.length}</span> outputs created
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={extractImages}
                  onChange={(e) => setExtractImages(e.target.checked)}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-2 focus:ring-purple-500"
                />
                <span className="text-sm font-medium text-gray-700 group-hover:text-purple-600 transition-colors">
                  Also Extract Images
                </span>
              </label>
              <div className="text-xs text-gray-500 px-3 py-1 bg-gray-100 rounded-full">
                {extractImages ? '1 image/min' : '4 images/min'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Images Panel */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 fade-in">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-indigo-600" />
              <h2 className="text-xl font-bold text-gray-800">Images Folder</h2>
              <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded-full font-semibold">
                {filteredImages.length}
              </span>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search images..."
              value={searchImage}
              onChange={(e) => setSearchImage(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Images List */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filteredImages.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <ImageIcon className="w-16 h-16 mx-auto mb-3 opacity-50" />
                <p>No images found</p>
                <p className="text-sm mt-1">Upload images to get started</p>
              </div>
            ) : (
              filteredImages.map((img) => (
                <div
                  key={img.name}
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors group"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <ImageIcon className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-800 truncate">{img.name}</p>
                      <p className="text-xs text-gray-500">{formatSize(img.size)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleView(img.name, 'image')}
                      className="p-2 hover:bg-indigo-100 text-indigo-600 rounded transition-colors"
                      title="View"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(img.name, 'image')}
                      className="p-2 hover:bg-blue-100 text-blue-600 rounded transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(img.name, 'image')}
                      className="p-2 hover:bg-red-100 text-red-600 rounded transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Outputs Panel */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 fade-in">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-purple-600" />
              <h2 className="text-xl font-bold text-gray-800">Output Folder</h2>
              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full font-semibold">
                {filteredOutputs.length}
              </span>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search outputs..."
              value={searchOutput}
              onChange={(e) => setSearchOutput(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Outputs List */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filteredOutputs.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FileText className="w-16 h-16 mx-auto mb-3 opacity-50" />
                <p>No outputs yet</p>
                <p className="text-sm mt-1">Run extraction to create DOCX files</p>
              </div>
            ) : (
              filteredOutputs.map((out) => (
                <div
                  key={out.name}
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors group"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <FileText className="w-5 h-5 text-purple-600 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-800 truncate">{out.name}</p>
                      <p className="text-xs text-gray-500">{formatSize(out.size)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => copyToClipboard(out.name)}
                      className="p-2 hover:bg-green-100 text-green-600 rounded transition-colors"
                      title="Copy to Clipboard"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleView(out.name, 'docx')}
                      className="p-2 hover:bg-purple-100 text-purple-600 rounded transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(out.name, 'output')}
                      className="p-2 hover:bg-blue-100 text-blue-600 rounded transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(out.name, 'output')}
                      className="p-2 hover:bg-red-100 text-red-600 rounded transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Image Viewer Modal */}
      {viewMode === 'image' && selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-6"
          onClick={() => setViewMode(null)}
        >
          <div className="max-w-5xl max-h-[90vh] bg-white rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 bg-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800">{selectedImage}</h3>
              <button
                onClick={() => setViewMode(null)}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700"
              >
                Close
              </button>
            </div>
            <div className="p-6 overflow-auto max-h-[80vh]">
              <img
                src={`${API_BASE}/download/image/${selectedImage}`}
                alt={selectedImage}
                className="max-w-full h-auto mx-auto"
              />
            </div>
          </div>
        </div>
      )}

      {/* DOCX Editor Modal */}
      {viewMode === 'docx' && editingDocx && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-6"
          onClick={() => {
            setViewMode(null)
            setEditingDocx(null)
          }}
        >
          <div className="max-w-5xl w-full max-h-[90vh] bg-white rounded-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Edit className="w-5 h-5 text-white" />
                <h3 className="font-semibold text-white">{editingDocx}</h3>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={saveDocxContent}
                  className="px-4 py-2 bg-white text-purple-600 rounded-lg hover:bg-gray-100 font-semibold transition-colors"
                >
                  Save Changes
                </button>
                <button
                  onClick={() => {
                    setViewMode(null)
                    setEditingDocx(null)
                  }}
                  className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="p-6 overflow-auto flex-1">
              <textarea
                value={docxContent}
                onChange={(e) => setDocxContent(e.target.value)}
                className="w-full h-full min-h-[500px] p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none font-mono text-sm resize-none"
                placeholder="Edit your extracted text here..."
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
