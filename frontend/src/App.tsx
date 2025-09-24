// src/App.tsx
import { useMemo, useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { ConnectionProvider, WalletProvider, useAnchorWallet, useConnection } from '@solana/wallet-adapter-react';
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL, clusterApiUrl } from '@solana/web3.js';
import { AnchorProvider, Program, BN } from '@coral-xyz/anchor';
import { Buffer } from 'buffer';

window.Buffer = Buffer;

import idl from './blog_dapp.json';
import { BlogDapp } from './blog_dapp.ts';

import '@solana/wallet-adapter-react-ui/styles.css';

// --- Tipos e Contexto ---
type Post = {
    publicKey: PublicKey;
    account: {
        author: PublicKey;
        timestamp: BN;
        title: number[];
        content: number[];
    }
};
type ProgramTypes = Program<BlogDapp>;
interface Workspace { provider: AnchorProvider | null; program: ProgramTypes | null; }
const WorkspaceContext = createContext<Workspace | null>(null);
const useWorkspace = (): Workspace => {
    const context = useContext(WorkspaceContext);
    if (!context) throw new Error("useWorkspace must be used within a WorkspaceProvider");
    return context;
};

const WorkspaceProvider = ({ children }: { children: ReactNode }) => {
    const { connection } = useConnection();
    const wallet = useAnchorWallet();
    const provider = useMemo(() => wallet ? new AnchorProvider(connection, wallet, AnchorProvider.defaultOptions()) : null, [connection, wallet]);
    const program = useMemo(() => provider ? new Program<BlogDapp>(idl as BlogDapp, provider) : null, [provider]);
    return <WorkspaceContext.Provider value={{ provider, program }}>{children}</WorkspaceContext.Provider>;
};

// --- Componente PostCard ---
const PostCard = ({ post, onUpdate }: { post: Post, onUpdate: () => void }) => {
    const { program } = useWorkspace();
    const { publicKey: userWallet } = useAnchorWallet() ?? {};
    const [isEditing, setIsEditing] = useState(false);
    const [updatedTitle, setUpdatedTitle] = useState('');
    const [updatedContent, setUpdatedContent] = useState('');
    const [tipAmount, setTipAmount] = useState('0.1');
    const [loading, setLoading] = useState(false);

    const isAuthor = userWallet && userWallet.equals(post.account.author);
    const decodeString = (bytes: number[]) => Buffer.from(bytes).toString('utf8').replace(/\0/g, '');

    const startEditing = () => {
        setUpdatedTitle(decodeString(post.account.title));
        setUpdatedContent(decodeString(post.account.content));
        setIsEditing(true);
    };

    const updatePost = async () => {
        if (!program || !userWallet) return;
        setLoading(true);
        try {
            await program.methods.updatePost(updatedTitle, updatedContent)
                .accountsStrict({
                    post: post.publicKey,
                    author: userWallet,
                })
                .rpc();
            alert("Post updated successfully!");
            setIsEditing(false);
            onUpdate();
        } catch (err) {
            console.error("Error updating post:", err);
            alert("Error: " + (err as Error).message);
        } finally {
            setLoading(false);
        }
    };

    const tipPost = async () => {
        if (!program || !userWallet) return;
        setLoading(true);
        try {
            const amountInLamports = new BN(parseFloat(tipAmount) * LAMPORTS_PER_SOL);
            await program.methods.tipPost(amountInLamports)
                .accountsStrict({
                    post: post.publicKey,
                    author: post.account.author,
                    tipper: userWallet,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();
            alert(`Successfully tipped ${tipAmount} SOL!`);
        } catch (err) {
            console.error("Error tipping post:", err);
            alert("Error: " + (err as Error).message);
        } finally {
            setLoading(false);
        }
    };

    if (isEditing) {
        return (
            <div className="post-card editing">
                <input type="text" value={updatedTitle} onChange={(e) => setUpdatedTitle(e.target.value)} />
                <textarea value={updatedContent} onChange={(e) => setUpdatedContent(e.target.value)} />
                <div className="card-actions">
                    <button onClick={updatePost} disabled={loading}>{loading ? "Saving..." : "Save"}</button>
                    <button onClick={() => setIsEditing(false)} className="secondary">Cancel</button>
                </div>
            </div>
        );
    }

    return (
        <div className="post-card">
            <h3>{decodeString(post.account.title)}</h3>
            <p>{decodeString(post.account.content)}</p>
            <small>By: {post.account.author.toBase58()}</small>
            <div className="card-actions">
                <div className="tip-section">
                    <input type="number" value={tipAmount} onChange={(e) => setTipAmount(e.target.value)} step="0.1" min="0" />
                    <button onClick={tipPost} disabled={loading}>{loading ? "Tipping..." : "Tip SOL"}</button>
                </div>
                {isAuthor && <button onClick={startEditing} className="secondary" disabled={loading}>Edit</button>}
            </div>
        </div>
    );
};

// --- Componente Principal do Blog ---
const BlogComponent = () => {
    const { program } = useWorkspace();
    const { publicKey } = useAnchorWallet() ?? {};
    const [posts, setPosts] = useState<Post[]>([]);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [blogInitialized, setBlogInitialized] = useState(false);

    const getStatePda = () => {
        if (!program) return null;
        const [statePda] = PublicKey.findProgramAddressSync([Buffer.from("state")], program.programId);
        return statePda;
    };

    const fetchPosts = async () => {
        if (!program) return;
        try {
            const fetched = await program.account.postAccount.all();
            setPosts([...fetched].sort((a, b) => b.account.timestamp.cmp(a.account.timestamp)) as Post[]);
        } catch (e) { console.error("Error fetching posts:", e); }
    };

    useEffect(() => {
        const checkBlogInitialized = async () => {
            if (!program) return;
            const statePda = getStatePda();
            if (!statePda) return;
            try {
                await program.account.blogState.fetch(statePda);
                setBlogInitialized(true);
                fetchPosts();
            } catch (e) {
                console.log("Blog not initialized.");
                setBlogInitialized(false);
            }
        };
        checkBlogInitialized();
    }, [program]);

    const initializeBlog = async () => {
        if (!program || !publicKey) return;
        setLoading(true);
        try {
            const statePda = getStatePda();
            if (!statePda) return;

            await program.methods.initialize()
                .accountsStrict({
                    state: statePda,
                    admin: publicKey,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();

            alert("Blog initialized successfully!");
            setBlogInitialized(true);
        } catch (err) {
            console.error("Error initializing blog:", err);
            alert("Error: " + (err as Error).message);
        } finally {
            setLoading(false);
        }
    };
    
    const createPost = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!program || !publicKey) return;
        setLoading(true);
        try {
            const statePda = getStatePda();
            if (!statePda) return;
            const stateAccount = await program.account.blogState.fetch(statePda);
            const postCount = stateAccount.postCount.toNumber();
            const postCountBuffer = Buffer.alloc(8);
            postCountBuffer.writeBigUInt64LE(BigInt(postCount));
            const [postPda] = PublicKey.findProgramAddressSync([Buffer.from("post"), postCountBuffer], program.programId);
            await program.methods.createPost(title, content).accountsStrict({
                state: statePda,
                post: postPda,
                author: publicKey,
                systemProgram: SystemProgram.programId,
            }).rpc();
            setTitle('');
            setContent('');
            await fetchPosts();
        } catch (err) { 
            console.error("Error creating post:", err); 
            alert(`Error creating post: ${(err as Error).message}`);
        } finally {
            setLoading(false);
        }
    };

    if (!publicKey) return <h2>Please connect your wallet.</h2>;
    if (!blogInitialized) return (
        <div>
            <h2>Blog Not Initialized</h2>
            <p>Please initialize the blog to start creating posts.</p>
            <button onClick={initializeBlog} disabled={loading || !program}>
                {loading ? "Initializing..." : (program ? "Initialize Blog" : "Initialize")}
            </button>
        </div>
    );

    return (
        <>
            <form onSubmit={createPost} className="post-form">
                <h2>Create Post</h2>
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" required />
                <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Content" required />
                <button type="submit" disabled={loading || !program}>
                    {loading ? "Creating..." : "Create Post"}
                </button>
            </form>
            <h2>Posts</h2>
            <div className="posts-grid">
                {posts.map((p) => (
                    <PostCard key={p.publicKey.toBase58()} post={p} onUpdate={fetchPosts} />
                ))}
            </div>
        </>
    );
};

// --- Componente App (Wrapper Principal) ---
function App() {
    // MUDANÇA IMPORTANTE: Conectando à Devnet
    const endpoint = useMemo(() => clusterApiUrl("devnet"), []);
    
    const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);
    return (
        <ConnectionProvider endpoint={endpoint}>
            <WalletProvider wallets={wallets} autoConnect>
                <WalletModalProvider>
                    <header>
                        <h1>Solana Blog dApp</h1>
                        <WalletMultiButton />
                    </header>
                    <main>
                        <WorkspaceProvider>
                            <BlogComponent />
                        </WorkspaceProvider>
                    </main>
                </WalletModalProvider>
            </WalletProvider>
        </ConnectionProvider>
    );
}

export default App;
