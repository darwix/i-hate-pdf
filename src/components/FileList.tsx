import { Draggable, Droppable } from '@hello-pangea/dnd';

interface FileListProps {
  files: File[];
  onRemove: (index: number) => void;
}

export function FileList({ files, onRemove }: FileListProps) {
  if (files.length === 0) return null;

  return (
    <Droppable droppableId="file-list">
      {(provided) => (
        <div 
          className="file-list"
          {...provided.droppableProps}
          ref={provided.innerRef}
        >
          {files.map((file, index) => (
            <Draggable key={`${file.name}-${index}`} draggableId={`${file.name}-${index}`} index={index}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.draggableProps}
                  {...provided.dragHandleProps}
                  className={`file-item ${snapshot.isDragging ? 'dragging-item' : ''}`}
                  style={{...provided.draggableProps.style}}
                >
                  <div className="file-info">
                    <span className="drag-handle" title="Drag to reorder">⋮⋮</span>
                    <span className="file-icon">📑</span>
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                  </div>
                  <div className="file-actions">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onRemove(index); }} 
                      className="action-btn remove-btn"
                      title="Remove"
                    >
                      ❌
                    </button>
                  </div>
                </div>
              )}
            </Draggable>
          ))}
          {provided.placeholder}
        </div>
      )}
    </Droppable>
  );
}
