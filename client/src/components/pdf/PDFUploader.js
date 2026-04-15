import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, X, AlertTriangle, CheckCircle2, Download, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { pdfAPI, downloadBlob } from '../../services/api';
import { useTimetable } from '../../hooks/useTimetable';
import { detectAllClashes } from '../../utils/clashDetector';

export default function PDFUploader() {
  const [file,        setFile]        = useState(null);
  const [parsing,     setParsing]     = useState(false);
  const [generating,  setGenerating]  = useState(false);
  const [result,      setResult]      = useState(null); // { data, clashes }
  const { importClasses }             = useTimetable();

  const onDrop = useCallback((accepted) => {
    if (accepted[0]) {
      setFile(accepted[0]);
      setResult(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    onDropRejected: () => toast.error('Invalid file. Please upload a PDF under 10MB.'),
  });

  const handleParse = async () => {
    if (!file) return;
    setParsing(true);
    try {
      const res = await pdfAPI.uploadAndParse(file);
      const { data, clashes } = res.data;

      // Re-run clash detection on extracted data for display
      const withIds = data.map((c, i) => ({ ...c, _id: `pdf_${i}`, id: `pdf_${i}` }));
      const detectedClashes = detectAllClashes(withIds);

      setResult({ classes: withIds, clashes: detectedClashes, rawData: data });
      toast.success(`Extracted ${data.length} class${data.length !== 1 ? 'es' : ''} from PDF`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'PDF parsing failed');
    } finally {
      setParsing(false);
    }
  };

  const handleImport = async () => {
    if (!result?.rawData) return;
    await importClasses(result.rawData);
  };

  const handleGenerateAnnotated = async () => {
    if (!result?.rawData) return;
    setGenerating(true);
    try {
      const res = await pdfAPI.generateFromData(result.rawData);
      downloadBlob(res.data, 'timetable_annotated.pdf');
      toast.success('Annotated PDF downloaded!');
    } catch (err) {
      toast.error('PDF generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const clashingIds = new Set(
    (result?.clashes || []).flatMap(c => [String(c.classA.id || c.classA._id), String(c.classB.id || c.classB._id)])
  );

  return (
    <div className="space-y-5">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200
          ${isDragActive ? 'border-blue-400 bg-blue-50 dropzone-active' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'}
          ${file ? 'border-green-300 bg-green-50' : ''}
        `}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          {file ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <FileText size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-800">{file.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {(file.size / 1024).toFixed(0)} KB · Ready to parse
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}
                className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
              >
                <X size={12} /> Remove file
              </button>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <Upload size={24} className="text-slate-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-700">
                  {isDragActive ? 'Drop PDF here' : 'Drag & drop a timetable PDF'}
                </p>
                <p className="text-xs text-slate-400 mt-1">or click to browse · max 10 MB</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Parse button */}
      {file && !result && (
        <button
          onClick={handleParse}
          disabled={parsing}
          className="btn-primary w-full justify-center"
        >
          {parsing ? (
            <><span className="animate-spin">⚙</span> Parsing PDF...</>
          ) : (
            <><FileText size={16} /> Extract Timetable</>
          )}
        </button>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-4 animate-fade-in">
          {/* Summary */}
          <div className={`flex items-center gap-3 p-3 rounded-xl border ${
            result.clashes.length > 0 ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'
          }`}>
            {result.clashes.length > 0
              ? <AlertTriangle size={18} className="text-red-500 flex-shrink-0" />
              : <CheckCircle2 size={18} className="text-green-500 flex-shrink-0" />
            }
            <div>
              <p className="text-sm font-medium text-slate-800">
                {result.classes.length} classes extracted
              </p>
              <p className={`text-xs mt-0.5 ${result.clashes.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {result.clashes.length > 0
                  ? `${result.clashes.length} clash${result.clashes.length > 1 ? 'es' : ''} detected`
                  : 'No clashes detected'
                }
              </p>
            </div>
          </div>

          {/* Extracted classes table */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-3 py-2 border-b border-slate-200">
              <p className="text-xs font-semibold text-slate-700">Extracted Classes</p>
            </div>
            <div className="max-h-56 overflow-y-auto">
              {result.classes.map((cls, i) => {
                const isClashing = clashingIds.has(String(cls.id || cls._id));
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-3 px-3 py-2 border-b border-slate-100 last:border-0 text-xs ${
                      isClashing ? 'bg-red-50' : 'bg-white'
                    }`}
                  >
                    {isClashing
                      ? <AlertTriangle size={12} className="text-red-500 flex-shrink-0" />
                      : <CheckCircle2 size={12} className="text-green-500 flex-shrink-0" />
                    }
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${isClashing ? 'text-red-700' : 'text-slate-800'}`}>
                        {cls.subject}
                      </p>
                    </div>
                    <p className="text-slate-500 flex-shrink-0">{cls.day}</p>
                    <p className="text-slate-400 flex-shrink-0">{cls.startTime}–{cls.endTime}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Clash list */}
          {result.clashes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-red-700">Detected Clashes</p>
              {result.clashes.map((clash, i) => (
                <div key={i} className="bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs">
                  <p className="font-medium text-red-800">
                    {clash.classA.subject} ↔ {clash.classB.subject}
                  </p>
                  <p className="text-red-500 mt-0.5">
                    {clash.day} · Overlap {clash.overlapStart}–{clash.overlapEnd}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleImport}
              className="btn-primary flex-1 justify-center"
            >
              <Plus size={16} /> Import to Timetable
            </button>
            <button
              onClick={handleGenerateAnnotated}
              disabled={generating}
              className="btn-outline flex-1 justify-center"
            >
              {generating
                ? <span className="animate-spin text-sm">⚙</span>
                : <Download size={16} />
              }
              Download Annotated PDF
            </button>
          </div>
        </div>
      )}

      {/* Format hint */}
      <div className="rounded-xl bg-blue-50 border border-blue-100 p-3">
        <p className="text-xs font-medium text-blue-700 mb-1">Supported PDF format</p>
        <p className="text-xs text-blue-600 font-mono">
          Subject    Day    09:00  11:00
        </p>
        <p className="text-xs text-blue-500 mt-1">
          Each line should contain: subject name, day of week, start time, end time.
        </p>
      </div>
    </div>
  );
}
