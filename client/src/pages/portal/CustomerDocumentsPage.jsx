import { useEffect, useState } from 'react';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';

export default function CustomerDocumentsPage() {
  const { addToast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Customer Upload');
  const [file, setFile] = useState(null);

  useEffect(() => {
    setLoading(true);
    customerApi
      .get('/customer/documents')
      .then((res) => setDocuments(res.data?.documents || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title.trim() || file.name);
      formData.append('category', category);

      const res = await customerApi.post('/customer/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDocuments((prev) => [res.data.document, ...prev]);
      addToast({
        title: 'Document uploaded',
        message: res.data.document.title,
        type: 'success',
      });
      setTitle('');
      setFile(null);
    } catch (err) {
      addToast({
        title: 'Upload failed',
        message: err.response?.data?.message || 'Could not upload file.',
        type: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc) => {
    try {
      const res = await customerApi.get(
        `/customer/documents/${doc._id}/download`,
        { responseType: 'blob' }
      );
      const url = URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', doc.originalName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      addToast({
        title: 'Download failed',
        message: 'You are not authorized or the file is unavailable.',
        type: 'error',
      });
    }
  };

  const handleDelete = async (doc) => {
    try {
      await customerApi.delete(`/customer/documents/${doc._id}`);
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      addToast({
        title: 'Document deleted',
        message: doc.title,
        type: 'info',
      });
    } catch (err) {
      addToast({
        title: 'Cannot delete',
        message: err.response?.data?.message || 'Unable to delete document.',
        type: 'error',
      });
    }
  };

  return (
    <PageTransition>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
          Authorized Documents
        </h1>
        <p className="text-sm text-[#778398] mt-1">
          Securely upload compliance or onboarding files and download shared
          contracts & proposals.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white border border-[#E6EAF0] rounded-2xl p-5 mb-6 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold mb-1">
            Document Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Signed NDA"
            className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
          >
            <option value="Customer Upload">Customer Upload</option>
            <option value="Compliance">Compliance</option>
            <option value="Contract">Contract</option>
            <option value="Proposal">Proposal</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            Select File (max 5MB) *
          </label>
          <input
            type="file"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-[#778398] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#5367E8]/10 file:text-[#5367E8] file:font-semibold"
          />
        </div>
        <button
          type="submit"
          disabled={uploading || !file}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Upload Document'}
        </button>
      </form>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents available"
          description="Upload a document above or wait for your sales rep to share proposals."
        />
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <div
              key={doc._id}
              className="bg-white border border-[#E6EAF0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-[#5367E8]/10 text-[#5367E8] shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#202B3C]">
                      {doc.title}
                    </h3>
                    <StatusBadge label={doc.category} tone="in_progress" />
                  </div>
                  <p className="text-xs text-[#778398] mt-0.5">
                    {doc.originalName} · {Math.max(1, Math.round(doc.size / 1024))}{' '}
                    KB · Uploaded by {doc.uploadedByName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F5F7FB] hover:bg-[#5367E8] hover:text-white text-xs font-semibold text-[#202B3C] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                {doc.uploadedByRole === 'customer' && (
                  <button
                    type="button"
                    onClick={() => handleDelete(doc)}
                    className="p-1.5 rounded-lg text-[#778398] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete uploaded file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
