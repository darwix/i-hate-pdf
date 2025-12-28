import { useState } from 'react';
import { Home } from './components/Home';
import { DeleteFeature } from './components/features/DeleteFeature';
import { MergeFeature } from './components/features/MergeFeature';
import './index.css';

type Feature = 'home' | 'merge' | 'delete';

function App() {
  const [currentFeature, setCurrentFeature] = useState<Feature>('home');

  return (
    <div className="app-wrapper">
      <div className="glass-layer" />
      <div className="app-container">
        {currentFeature !== 'home' && (
          <header className="app-header">
            <h1>i hate pdf</h1>
          </header>
        )}
        
        <main className="app-content">
          {currentFeature === 'home' && (
            <Home onNavigate={setCurrentFeature} />
          )}
          
          {currentFeature === 'merge' && (
            <MergeFeature onBack={() => setCurrentFeature('home')} />
          )}

          {currentFeature === 'delete' && (
            <DeleteFeature onBack={() => setCurrentFeature('home')} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
