
interface HomeProps {
  onNavigate: (feature: 'merge' | 'delete' | 'split') => void;
}

export function Home({ onNavigate }: HomeProps) {
  return (
    <div className="home-container">
      <div className="home-header">
        <h1>i hate pdf</h1>
      </div>
      
      <p className="subtitle">Select a tool to get started</p>
      
      <div className="features-grid">
        <div className="feature-card" onClick={() => onNavigate('merge')}>
          <div className="feature-icon">⛓️</div>
          <h3>Merge PDFs</h3>
          <p>Combine multiple PDF files into one single document.</p>
        </div>

        <div className="feature-card" onClick={() => onNavigate('delete')}>
          <div className="feature-icon">✂️</div>
          <h3>Delete Pages</h3>
          <p>Remove specific pages from a PDF document.</p>
        </div>

        <div className="feature-card" onClick={() => onNavigate('split')}>
          <div className="feature-icon">🥞</div>
          <h3>Split PDF</h3>
          <p>Separate one page or a whole set for easy conversion into independent PDF files.</p>
        </div>
      </div>
    </div>
  );
}
