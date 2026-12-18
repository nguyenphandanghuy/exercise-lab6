import { AuthModal } from './components/AuthModal';
import { PostFeed } from './components/PostFeed';

export function App() {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <header>
        <h1>UIT Lab 6 - Auth &amp; Feed Hygiene</h1>
      </header>
      <AuthModal />
      <PostFeed />
    </main>
  );
}

export default App;