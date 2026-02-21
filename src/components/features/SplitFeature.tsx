import { useState, useEffect } from 'react';
import {
  getPageCount,
  splitPdfByRanges,
  createZipFromPdfs,
  downloadFile
} from '../../utils/pdfHandler';
import { DropZone } from '../DropZone';
import { PageThumbnail } from '../PageThumbnail';

interface SplitRange {
  from: number;
  to: number;
}

interface SplitFeatureProps {
  onBack: () => void;
}

type SplitMode = 'range' | 'pages' | 'size';
type RangeMode = 'custom' | 'fixed';

export function SplitFeature({ onBack }: SplitFeatureProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);

  // Settings
  const [splitMode, setSplitMode] = useState<SplitMode>('range');
  const [rangeMode, setRangeMode] = useState<RangeMode>('custom');
  const [ranges, setRanges] = useState<SplitRange[]>([{ from: 1, to: 1 }]);
  const [fixedRangeSize, setFixedRangeSize] = useState<number>(1);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [maxFileSizeMB, setMaxFileSizeMB] = useState<number>(5);
  const [mergeAll, setMergeAll] = useState(false);

  useEffect(() => {
    if (pageCount > 0 && splitMode === 'range' && rangeMode === 'custom' && ranges.length === 1 && ranges[0].to === 1) {
       setRanges([{ from: 1, to: pageCount }]);
    }
  }, [pageCount, splitMode, rangeMode]);

  const handleFilesAdded = async (files: File[]) => {
    const selectedFile = files[0];
    setFile(selectedFile);
    try {
      const count = await getPageCount(selectedFile);
      setPageCount(count);
      setRanges([{ from: 1, to: count }]);
      setSelectedPages(Array.from({ length: count }, (_, i) => i + 1));
    } catch (error) {
      console.error("Error reading PDF:", error);
      alert("Failed to read PDF.");
      setFile(null);
    }
  };

  const addRange = () => {
    setRanges(prev => [...prev, { from: 1, to: pageCount }]);
  };

  const removeRange = (index: number) => {
    setRanges(prev => prev.filter((_, i) => i !== index));
  };

  const updateRange = (index: number, field: 'from' | 'to', value: number) => {
    const val = Math.max(1, Math.min(pageCount, value));
    setRanges(prev => prev.map((r, i) => i === index ? { ...r, [field]: val } : r));
  };

  const togglePageSelection = (pageNum: number) => {
    setSelectedPages(prev =>
      prev.includes(pageNum) ? prev.filter(p => p !== pageNum) : [...prev, pageNum]
    );
  };

  const onSplit = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      let finalRanges: SplitRange[] = [];

      if (splitMode === 'range') {
        if (rangeMode === 'custom') {
          finalRanges = ranges;
        } else {
          for (let i = 1; i <= pageCount; i += fixedRangeSize) {
            finalRanges.push({ from: i, to: Math.min(i + fixedRangeSize - 1, pageCount) });
          }
        }
      } else if (splitMode === 'pages') {
        if (selectedPages.length === 0) {
          alert('Please select at least one page');
          setIsProcessing(false);
          return;
        }
        finalRanges = [...selectedPages].sort((a, b) => a - b).map(p => ({ from: p, to: p }));
      } else if (splitMode === 'size') {
        // Heuristic: split by page count proportional to size
        const totalSize = file.size;
        const targetSize = maxFileSizeMB * 1024 * 1024;
        const numParts = Math.ceil(totalSize / targetSize);
        const pagesPerPart = Math.ceil(pageCount / numParts);
        for (let i = 1; i <= pageCount; i += pagesPerPart) {
          finalRanges.push({ from: i, to: Math.min(i + pagesPerPart - 1, pageCount) });
        }
      }

      const result = await splitPdfByRanges(file, finalRanges, mergeAll);

      if (result.length === 1) {
        downloadFile(result[0].data, result[0].name);
      } else {
        const pdfObjects = result.map(r => ({
          name: r.name,
          bytes: r.data
        }));
        const zipBytes = await createZipFromPdfs(pdfObjects);
        downloadFile(zipBytes, `${file.name.replace('.pdf', '')}_split.zip`, 'application/zip');
      }
    } catch (error) {
      console.error('Error splitting PDF:', error);
      alert('Failed to split PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="feature-container split-feature">
      <div className="feature-header">
        <button onClick={onBack} className="back-btn">← Back</button>
        <h2>Split PDF</h2>
      </div>

      {!file ? (
        <DropZone onFilesAdded={handleFilesAdded} />
      ) : (
        <div className="split-workspace">
          <div className="split-main">
             <div className="file-summary">
               <span className="file-icon">📑</span>
               <strong>{file.name}</strong>
               <button className="change-file-btn" onClick={() => setFile(null)}>Change File</button>
             </div>

             <div className="pages-grid split-grid">
               {Array.from({ length: pageCount }, (_, i) => i + 1).map(pageNum => {
                 let isActive = false;
                 if (splitMode === 'range') {
                   isActive = ranges.some(r => pageNum >= r.from && pageNum <= r.to);
                 } else if (splitMode === 'pages') {
                   isActive = selectedPages.includes(pageNum);
                 } else {
                   isActive = true;
                 }

                 return (
                   <div
                     key={pageNum}
                     className={`page-card ${isActive ? 'active' : 'inactive'}`}
                     onClick={() => splitMode === 'pages' && togglePageSelection(pageNum)}
                   >
                     <PageThumbnail file={file} pageNumber={pageNum} width={200} />
                     <span className="page-number-overlay">Page {pageNum}</span>
                   </div>
                 );
               })}
             </div>
          </div>

          <aside className="split-sidebar">
            <div className="split-tabs">
              <button
                className={splitMode === 'range' ? 'active' : ''}
                onClick={() => setSplitMode('range')}
              >
                Range
              </button>
              <button
                className={splitMode === 'pages' ? 'active' : ''}
                onClick={() => setSplitMode('pages')}
              >
                Pages
              </button>
              <button
                className={splitMode === 'size' ? 'active' : ''}
                onClick={() => setSplitMode('size')}
              >
                Size
              </button>
            </div>

            <div className="sidebar-content">
              {splitMode === 'range' && (
                <div className="range-settings">
                  <div className="sub-mode-toggle">
                    <button
                      className={rangeMode === 'custom' ? 'active' : ''}
                      onClick={() => setRangeMode('custom')}
                    >
                      Custom
                    </button>
                    <button
                      className={rangeMode === 'fixed' ? 'active' : ''}
                      onClick={() => setRangeMode('fixed')}
                    >
                      Fixed
                    </button>
                  </div>

                  {rangeMode === 'custom' ? (
                    <div className="custom-ranges">
                      {ranges.map((range, index) => (
                        <div key={index} className="range-item">
                          <div className="range-label">Range {index + 1}</div>
                          <div className="range-inputs">
                            <div className="input-group">
                              <label>From</label>
                              <input
                                type="number"
                                value={range.from}
                                onChange={(e) => updateRange(index, 'from', parseInt(e.target.value))}
                                min={1}
                                max={pageCount}
                              />
                            </div>
                            <div className="input-group">
                              <label>To</label>
                              <input
                                type="number"
                                value={range.to}
                                onChange={(e) => updateRange(index, 'to', parseInt(e.target.value))}
                                min={1}
                                max={pageCount}
                              />
                            </div>
                            {ranges.length > 1 && (
                              <button className="remove-range-btn" onClick={() => removeRange(index)}>×</button>
                            )}
                          </div>
                        </div>
                      ))}
                      <button className="add-range-btn" onClick={addRange}>+ Add Range</button>
                    </div>
                  ) : (
                    <div className="fixed-range-settings">
                      <label>Split every</label>
                      <div className="input-with-unit">
                        <input
                          type="number"
                          value={fixedRangeSize}
                          onChange={(e) => setFixedRangeSize(Math.max(1, parseInt(e.target.value)))}
                          min={1}
                          max={pageCount}
                        />
                        <span>pages</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {splitMode === 'pages' && (
                <div className="pages-settings">
                  <p>Select the pages you want to extract from the PDF.</p>
                  <div className="selection-stats">
                    {selectedPages.length} pages selected
                  </div>
                  <button
                    className="secondary-btn"
                    onClick={() => setSelectedPages(Array.from({ length: pageCount }, (_, i) => i + 1))}
                  >
                    Select All
                  </button>
                  <button
                    className="secondary-btn"
                    onClick={() => setSelectedPages([])}
                  >
                    Deselect All
                  </button>
                </div>
              )}

              {splitMode === 'size' && (
                <div className="size-settings">
                  <label>Max size per file (approx)</label>
                  <div className="input-with-unit">
                    <input
                      type="number"
                      value={maxFileSizeMB}
                      onChange={(e) => setMaxFileSizeMB(Math.max(0.1, parseFloat(e.target.value)))}
                      step="0.1"
                    />
                    <span>MB</span>
                  </div>
                  <p className="hint">PDF will be split into parts of approximately this size.</p>
                </div>
              )}

              <div className="merge-option">
                <label className="checkbox-container">
                  <input
                    type="checkbox"
                    checked={mergeAll}
                    onChange={(e) => setMergeAll(e.target.checked)}
                  />
                  <span className="checkmark"></span>
                  Merge all ranges in one PDF file
                </label>
              </div>

              <button
                className="merge-btn split-btn"
                onClick={onSplit}
                disabled={isProcessing}
              >
                {isProcessing ? 'Processing...' : 'Split PDF'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
