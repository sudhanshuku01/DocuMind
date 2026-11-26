import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Copy,
  FileSearch,
  FileText,
  FolderOpen,
  Layers3,
  LoaderCircle,
  Menu,
  MessageSquarePlus,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { api } from "./api.js";

const STARTERS = [
  {
    icon: Search,
    title: "Find a specific answer",
    text: "Ask a question and find the details that matter.",
    question: "What are the main points discussed in these documents?",
  },
  {
    icon: BookOpen,
    title: "Understand a concept",
    text: "Turn a complicated passage into a clear explanation.",
    question: "Explain the main concept in these documents in simple terms.",
  },
  {
    icon: Layers3,
    title: "Connect the details",
    text: "Explore related information across your sources.",
    question: "What common themes appear across the documents?",
  },
];

function fileType(filename) {
  return filename.split(".").pop()?.toUpperCase() || "FILE";
}

function FileBadge({ filename, small = false }) {
  const type = fileType(filename);
  return (
    <span
      className={`file-badge ${type.toLowerCase()} ${small ? "small" : ""}`}
    >
      <FileText size={small ? 15 : 19} />
      <span>{type}</span>
    </span>
  );
}

function Answer({ text, sources, onSource }) {
  const linked = text.replace(/\[(\d+)\]/g, (label, number) =>
    sources.some((source) => source.citation === label)
      ? `[${number}](#source-${number})`
      : label,
  );

  return (
    <ReactMarkdown
      components={{
        a: ({ href, children }) => {
          const match = /^#source-(\d+)$/.exec(href || "");
          if (match) {
            const source = sources.find(
              (item) => item.citation === `[${match[1]}]`,
            );
            return (
              <button
                className="inline-citation"
                onClick={() => onSource(source)}
                aria-label={`View source ${match[1]}`}
              >
                {children}
              </button>
            );
          }
          return (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          );
        },
      }}
    >
      {linked}
    </ReactMarkdown>
  );
}

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [connected, setConnected] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [asking, setAsking] = useState(false);
  const [uploading, setUploading] = useState("");
  const [notice, setNotice] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(
    () => window.matchMedia("(min-width: 1001px)").matches,
  );
  const [activeSources, setActiveSources] = useState([]);
  const [activeSource, setActiveSource] = useState(null);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const fileInput = useRef(null);
  const textInput = useRef(null);
  const chatEnd = useRef(null);
  const requestController = useRef(null);
  const selectedDocument = documents.find(
    (document) => document.document_id === selectedId,
  );
  const visibleDocuments = documents.filter((document) =>
    document.filename.toLowerCase().includes(filter.toLowerCase()),
  );
  const totalChunks = documents.reduce(
    (sum, document) => sum + document.chunk_count,
    0,
  );

  async function loadDocuments(signal) {
    setLoadingDocuments(true);
    try {
      const [data] = await Promise.all([
        api("/documents", { signal }),
        api("/health", { signal }),
      ]);
      setDocuments(data.documents);
      setConnected(true);
      return true;
    } catch (error) {
      if (error.name !== "AbortError") {
        setConnected(false);
        setNotice({ kind: "error", text: error.message });
      }
      return false;
    } finally {
      if (!signal?.aborted) setLoadingDocuments(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadDocuments(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, asking]);

  useEffect(() => {
    function onEscape(event) {
      if (event.key === "Escape") {
        setMobileSidebar(false);
        setSourcesOpen(false);
      }
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, []);

  useEffect(() => () => requestController.current?.abort(), []);

  async function uploadFiles(files) {
    if (uploading || asking) return;
    const selectedFiles = Array.from(files || []);
    if (!selectedFiles.length) return;
    setNotice(null);
    let successful = 0;
    let lastId = null;
    const errors = [];
    for (let index = 0; index < selectedFiles.length; index += 1) {
      const file = selectedFiles[index];
      if (!/\.(pdf|txt|docx)$/i.test(file.name)) {
        errors.push(`${file.name}: choose a PDF, TXT, or DOCX file.`);
        continue;
      }
      setUploading(
        `Processing ${index + 1} of ${selectedFiles.length}: ${file.name}`,
      );
      const body = new FormData();
      body.append("file", file);
      try {
        const data = await api("/documents/upload", { method: "POST", body });
        successful += 1;
        lastId = data.document_id;
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
      }
    }
    const refreshed = await loadDocuments();
    if (lastId && refreshed) setSelectedId(lastId);
    setUploading("");
    if (fileInput.current) fileInput.current.value = "";
    if (errors.length) {
      setNotice({
        kind: "error",
        text: `${successful ? `${successful} uploaded. ` : ""}${errors.join(" ")}`,
      });
    } else if (successful && refreshed) {
      setNotice({
        kind: "success",
        text: `${successful === 1 ? "Your document is" : `${successful} documents are`} ready to explore.`,
      });
    }
  }

  function chooseDocument(id) {
    setSelectedId(id);
    setMobileSidebar(false);
    textInput.current?.focus();
  }

  function showSources(sources, source = sources[0]) {
    setActiveSources(sources);
    setActiveSource(source || null);
    setSourcesOpen(true);
  }

  async function ask(event) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || asking || uploading || !documents.length) return;
    const id = crypto.randomUUID();
    const scope = selectedDocument?.filename || "All documents";
    setMessages((previous) => [
      ...previous,
      { id, role: "user", text: trimmed, scope },
    ]);
    setQuestion("");
    setAsking(true);
    setNotice(null);
    const controller = new AbortController();
    requestController.current = controller;
    try {
      const data = await api("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          top_k: 3,
          document_id: selectedId,
        }),
        signal: controller.signal,
      });
      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.answer,
          sources: data.sources || [],
        },
      ]);
      setActiveSources(data.sources || []);
      setActiveSource(data.sources?.[0] || null);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "error",
          text:
            error.name === "AbortError"
              ? "Request stopped. You can ask another question."
              : error.message,
          retry: trimmed,
        },
      ]);
    } finally {
      requestController.current = null;
      setAsking(false);
      textInput.current?.focus();
    }
  }

  function newChat() {
    if (asking) return;
    setMessages([]);
    setActiveSources([]);
    setActiveSource(null);
    setQuestion("");
    setMobileSidebar(false);
    textInput.current?.focus();
  }

  async function copyAnswer(message) {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setNotice({
        kind: "error",
        text: "Could not copy the answer. You can select and copy its text.",
      });
    }
  }

  return (
    <div className={`app-shell ${sourcesOpen ? "" : "sources-hidden"}`}>
      {mobileSidebar && (
        <button
          className="sidebar-backdrop"
          aria-label="Close document sidebar"
          onClick={() => setMobileSidebar(false)}
        />
      )}
      <aside
        className={`sidebar ${mobileSidebar ? "mobile-open" : ""}`}
        aria-label="Document library"
      >
        <a className="brand" href="/" aria-label="DocuMind home">
          <span className="brand-mark">
            <BookOpen size={23} strokeWidth={1.8} />
          </span>
          <span>
            DocuMind<span className="brand-dot">.</span>
          </span>
        </a>
        <button className="new-chat" onClick={newChat} disabled={asking}>
          <MessageSquarePlus size={17} />
          New conversation<span className="key-hint">+</span>
        </button>

        <div className="library-heading">
          <span>YOUR LIBRARY</span>
          <button
            className="icon-button"
            aria-label="Refresh documents"
            onClick={() => loadDocuments()}
            disabled={loadingDocuments || !!uploading}
          >
            <RefreshCw size={15} className={loadingDocuments ? "spin" : ""} />
          </button>
        </div>
        <label className="library-search">
          <Search size={15} />
          <input
            aria-label="Search document names"
            placeholder="Find a document…"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </label>
        <button
          className={`all-documents ${selectedId === null ? "selected" : ""}`}
          onClick={() => chooseDocument(null)}
          disabled={asking}
        >
          <Layers3 size={18} />
          <span>All documents</span>
          <span className="count-badge">{documents.length}</span>
        </button>

        <div className="document-list">
          {loadingDocuments && !documents.length ? (
            <div className="library-empty">
              <LoaderCircle size={20} className="spin" />
              <p>Opening your library…</p>
            </div>
          ) : visibleDocuments.length ? (
            visibleDocuments.map((document) => (
              <button
                key={document.document_id}
                className={`document-item ${selectedId === document.document_id ? "selected" : ""}`}
                title={document.filename}
                onClick={() => chooseDocument(document.document_id)}
                disabled={asking}
              >
                <FileBadge filename={document.filename} small />
                <span className="document-info">
                  <span>{document.filename}</span>
                  <small>
                    {document.chunk_count}{" "}
                    {document.chunk_count === 1 ? "passage" : "passages"}
                  </small>
                </span>
                {selectedId === document.document_id && (
                  <span className="selection-mark">
                    <Check size={11} />
                  </span>
                )}
              </button>
            ))
          ) : (
            <div className="library-empty">
              <FolderOpen size={25} />
              <p>
                {filter ? "No matching documents" : "Your ideas start here"}
              </p>
              <small>
                {filter
                  ? "Try a different filename."
                  : "Upload your first document below."}
              </small>
            </div>
          )}
        </div>

        <div
          className={`upload-area ${dragging ? "dragging" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            uploadFiles(event.dataTransfer.files);
          }}
        >
          <input
            ref={fileInput}
            id="document-upload"
            type="file"
            accept=".pdf,.txt,.docx"
            multiple
            hidden
            disabled={!!uploading || asking}
            onChange={(event) => uploadFiles(event.target.files)}
          />
          <button
            className="upload-button"
            onClick={() => fileInput.current?.click()}
            disabled={!!uploading || asking}
          >
            {uploading ? (
              <LoaderCircle size={18} className="spin" />
            ) : (
              <Upload size={18} />
            )}
            <span>
              {uploading ? "Processing documents…" : "Upload documents"}
            </span>
          </button>
          <p>{uploading || "Drop files here · PDF, DOCX, TXT"}</p>
        </div>
        <div className="local-note">
          <span className="local-icon">
            <ShieldCheck size={18} />
          </span>
          <div>
            <strong>A little more private.</strong>
            <span>Your workspace runs locally.</span>
          </div>
        </div>
        <div className="sidebar-footer">
          <span className={`connection-dot ${connected ? "online" : ""}`} />
          <span>
            {connected
              ? "Backend connected"
              : loadingDocuments
                ? "Connecting…"
                : "Backend unavailable"}
          </span>
          <span className="version">v0.1</span>
        </div>
      </aside>

      <main className="workspace">
        <header className="workspace-header">
          <div className="workspace-title">
            <button
              className="icon-button mobile-menu"
              aria-label="Open document library"
              onClick={() => setMobileSidebar(true)}
            >
              <Menu size={20} />
            </button>
            <span className="workspace-symbol">
              <Sparkles size={17} />
            </span>
            <span>Research workspace</span>
            <span className="header-divider" />
            <span className="workspace-subtitle">
              A little clarity, a lot of possibility.
            </span>
          </div>
          <button
            className={`sources-toggle ${sourcesOpen ? "active" : ""}`}
            onClick={() => setSourcesOpen(!sourcesOpen)}
            aria-expanded={sourcesOpen}
          >
            {sourcesOpen ? (
              <PanelRightClose size={17} />
            ) : (
              <PanelRightOpen size={17} />
            )}
            <span>Sources</span>
          </button>
        </header>

        {notice && (
          <div
            className={`notice ${notice.kind}`}
            role={notice.kind === "error" ? "alert" : "status"}
          >
            <span>
              {notice.kind === "success" && <Check size={16} />}
              {notice.text}
            </span>
            <button
              className="icon-button"
              aria-label="Dismiss notification"
              onClick={() => setNotice(null)}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="conversation-scroll">
          {!messages.length ? (
            <div className="welcome">
              <div className="welcome-eyebrow">
                <span />
                YOUR DOCUMENTS, CONNECTED.
              </div>
              <div className="welcome-emblem">
                <BookOpen size={37} strokeWidth={1.4} />
                <span className="emblem-spark">
                  <Sparkles size={17} />
                </span>
              </div>
              <h1>
                Less searching.
                <br />
                <span>More understanding.</span>
              </h1>
              <p className="welcome-description">
                Bring your documents. Ask your questions.
                <br />
                Find clear answers, with the sources to back them up.
              </p>
              <div className="starter-grid">
                {STARTERS.map((starter) => (
                  <button
                    className="starter-card"
                    key={starter.title}
                    onClick={() => {
                      setQuestion(starter.question);
                      textInput.current?.focus();
                    }}
                    disabled={!documents.length || !!uploading}
                  >
                    <span className="starter-icon">
                      <starter.icon size={19} />
                    </span>
                    <strong>{starter.title}</strong>
                    <p>{starter.text}</p>
                    <span className="starter-action">
                      Explore
                      <ChevronRight size={14} />
                    </span>
                  </button>
                ))}
              </div>
              <div className="library-summary">
                <span className="summary-line" />
                <FolderOpen size={15} />
                <span>
                  {documents.length
                    ? `${documents.length} ${documents.length === 1 ? "document" : "documents"} · ${totalChunks} searchable passages`
                    : "Add a document to begin your next discovery"}{" "}
                </span>
                <span className="summary-line" />
              </div>
            </div>
          ) : (
            <div
              className="messages"
              aria-live="polite"
              aria-relevant="additions"
            >
              {messages.map((message) =>
                message.role === "user" ? (
                  <div className="user-message" key={message.id}>
                    <div className="user-bubble">{message.text}</div>
                    <span className="message-scope">
                      <FileText size={12} />
                      {message.scope}
                    </span>
                  </div>
                ) : message.role === "error" ? (
                  <div key={message.id} className="message-error" role="alert">
                    <CircleHelp size={19} />
                    <div>
                      <p>{message.text}</p>
                      <button
                        onClick={() => {
                          setQuestion(message.retry);
                          textInput.current?.focus();
                        }}
                      >
                        Put question back in composer
                      </button>
                    </div>
                  </div>
                ) : (
                  <article className="assistant-message" key={message.id}>
                    <div className="assistant-heading">
                      <span className="assistant-avatar">
                        <BookOpen size={16} />
                      </span>
                      <strong>DocuMind</strong>
                      <span>From your documents</span>
                    </div>
                    <div className="answer-body">
                      <Answer
                        text={message.text}
                        sources={message.sources}
                        onSource={(source) =>
                          showSources(message.sources, source)
                        }
                      />
                    </div>
                    {message.sources.length > 0 && (
                      <div className="source-chips">
                        {message.sources.map((source) => (
                          <button
                            key={source.chunk_id}
                            onClick={() => showSources(message.sources, source)}
                          >
                            <span>{source.citation}</span>
                            <FileText size={13} />
                            <span className="chip-filename">
                              {source.metadata.source}
                            </span>
                            {source.metadata.page != null && (
                              <small>p. {source.metadata.page}</small>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="answer-actions">
                      <button
                        className="text-button"
                        onClick={() => copyAnswer(message)}
                      >
                        {copiedId === message.id ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                        {copiedId === message.id ? "Copied" : "Copy answer"}
                      </button>
                      {message.sources.length > 0 && (
                        <button
                          className="text-button"
                          onClick={() => showSources(message.sources)}
                        >
                          <FileSearch size={14} />
                          View passages
                        </button>
                      )}
                    </div>
                  </article>
                ),
              )}
              {asking && (
                <div className="thinking" role="status">
                  <span className="assistant-avatar">
                    <BookOpen size={16} />
                  </span>
                  <span className="thinking-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>Reading your documents…</span>
                </div>
              )}
              <div ref={chatEnd} />
            </div>
          )}
        </div>

        <div className="composer-wrap">
          <div className="scope-bar">
            <span>SEARCHING IN</span>
            <span className="scope-name">
              <Layers3 size={13} />
              {selectedDocument?.filename || "All documents"}
            </span>
          </div>
          <form className="composer" onSubmit={ask}>
            <textarea
              ref={textInput}
              aria-label="Your question"
              placeholder={
                documents.length
                  ? "What would you like to understand?"
                  : "Upload a document to start exploring…"
              }
              value={question}
              maxLength={2000}
              rows={2}
              disabled={asking || !!uploading || !documents.length}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  event.currentTarget.form.requestSubmit();
                }
              }}
            />
            <div className="composer-bottom">
              <span>
                <Sparkles size={14} />
                Answers grounded in your documents
              </span>
              {asking ? (
                <button
                  type="button"
                  className="stop-button"
                  onClick={() => requestController.current?.abort()}
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  className="send-button"
                  disabled={
                    !question.trim() || !!uploading || !documents.length
                  }
                  aria-label="Send question"
                >
                  <ArrowUp size={21} />
                </button>
              )}
            </div>
          </form>
          <p className="composer-footnote">
            AI can make mistakes. Check the source passages for important
            details.<span>Enter to send · Shift + Enter for a new line</span>
          </p>
        </div>
      </main>

      {sourcesOpen && (
        <aside className="sources-panel" aria-label="Retrieved source passages">
          <div className="sources-header">
            <div>
              <FileSearch size={18} />
              <strong>Source notebook</strong>
            </div>
            <button
              className="icon-button"
              aria-label="Close sources"
              onClick={() => setSourcesOpen(false)}
            >
              <X size={17} />
            </button>
          </div>
          <p className="sources-intro">
            A closer look at the passages behind your research.
          </p>
          {activeSources.length ? (
            <>
              <div className="sources-label">
                RETRIEVED PASSAGES <span>{activeSources.length}</span>
              </div>
              <div className="source-selector">
                {activeSources.map((source) => (
                  <button
                    key={source.chunk_id}
                    className={
                      activeSource?.chunk_id === source.chunk_id
                        ? "selected"
                        : ""
                    }
                    onClick={() => setActiveSource(source)}
                  >
                    <span className="source-number">{source.citation}</span>
                    <span>
                      <strong>{source.metadata.source}</strong>
                      <small>
                        {source.metadata.page != null
                          ? `Page ${source.metadata.page}`
                          : `Passage ${source.metadata.chunk_index}`}
                      </small>
                    </span>
                    <ChevronRight size={15} />
                  </button>
                ))}
              </div>
              {activeSource && (
                <div className="passage-card">
                  <div className="passage-card-heading">
                    <FileBadge filename={activeSource.metadata.source} small />
                    <div>
                      <strong>{activeSource.metadata.source}</strong>
                      <span>
                        {activeSource.metadata.page != null
                          ? `Page ${activeSource.metadata.page} · `
                          : ""}
                        Passage {activeSource.metadata.chunk_index}
                      </span>
                    </div>
                  </div>
                  <blockquote>{activeSource.page_content}</blockquote>
                  <div className="passage-footer">
                    <BookOpen size={13} />
                    Original extracted text
                  </div>
                </div>
              )}
              <p className="source-disclaimer">
                These passages were supplied to the model. Review them to verify
                the answer.
              </p>
            </>
          ) : (
            <div className="sources-empty">
              <div className="source-illustration">
                <div className="paper paper-back" />
                <div className="paper paper-front">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <span className="paper-search">
                  <Search size={20} />
                </span>
              </div>
              <h2>Keep the context close.</h2>
              <p>
                Ask a question, then explore the original passages right here.
              </p>
              <div className="source-empty-detail">
                <Check size={14} />
                Original document text
              </div>
              <div className="source-empty-detail">
                <Check size={14} />
                Page references, when available
              </div>
            </div>
          )}
          <div className="notebook-footer">
            <ShieldCheck size={15} />
            <span>Your documents. Your perspective.</span>
          </div>
        </aside>
      )}
    </div>
  );
}
