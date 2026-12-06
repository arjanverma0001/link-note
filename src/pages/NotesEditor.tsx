import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { Link, useSearchParams } from "react-router-dom"
import type { AxiosError } from "axios"
import type { PartialBlock } from "@blocknote/core"
import { useCreateBlockNote } from "@blocknote/react"
import { BlockNoteView } from "@blocknote/shadcn"
import "@blocknote/core/fonts/inter.css"
import "@blocknote/shadcn/style.css"
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    ArrowLeft,
    Bold,
    Check,
    CheckSquare,
    Code,
    Code2,
    Heading1,
    Heading2,
    Heading3,
    Indent,
    Italic,
    List,
    ListOrdered,
    Minus,
    Outdent,
    Pencil,
    Pilcrow,
    Plus,
    Quote,
    Redo2,
    Save,
    Strikethrough,
    Table,
    Type,
    Underline,
    Undo2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { noteSchema, type NoteSchema } from "@/lib/noteEditorSchema"

interface NoteQuota {
    plan: string
    used: number
    limit: number | null
    remaining: number | null
}

interface NotePayload {
    _id: string
    title: string
    content: PartialBlock<
        NoteSchema["blockSchema"],
        NoteSchema["inlineContentSchema"],
        NoteSchema["styleSchema"]
    >[]
}

interface NoteApiResponse {
    status?: boolean
    error?: string
    data?: NotePayload
    quota?: NoteQuota
}

const FONT_OPTIONS = [
    { label: "Default Sans", value: "inherit" },
    { label: "Inter", value: "'Inter', sans-serif" },
    { label: "Georgia (Serif)", value: "Georgia, serif" },
    { label: "JetBrains Mono", value: "'JetBrains Mono', monospace" },
    { label: "System UI", value: "system-ui, sans-serif" },
]

const FONT_SIZE_OPTIONS = [
    { label: "13px", value: "13px" },
    { label: "14px", value: "14px" },
    { label: "16px", value: "16px" },
    { label: "18px", value: "18px" },
    { label: "22px", value: "22px" },
    { label: "28px", value: "28px" },
]

export function NotesEditor() {
    const [searchParams, setSearchParams] = useSearchParams()
    const queryNoteId = searchParams.get("noteId")

    const [noteId, setNoteId] = useState<string | null>(queryNoteId)
    const [quota, setQuota] = useState<NoteQuota | null>(null)

    const [title, setTitle] = useState("Untitled Note")
    const [draftTitle, setDraftTitle] = useState("Untitled Note")
    const [isEditingTitle, setIsEditingTitle] = useState(false)
    const titleInputRef = useRef<HTMLInputElement>(null)

    const [selectedFont, setSelectedFont] = useState("inherit")
    const [selectedSize, setSelectedSize] = useState("16px")
    const [isLoadingNote, setIsLoadingNote] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isDirty, setIsDirty] = useState(false)
    const [savedNotice, setSavedNotice] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [wordCount, setWordCount] = useState(0)

    const lastSavedSnapshotRef = useRef<string>("")
    const currentTitleRef = useRef<string>("Untitled Note")
    currentTitleRef.current = title

    const editor = useCreateBlockNote({
        schema: noteSchema,
        initialContent: [{ type: "paragraph", content: "" }]
    })

    const serializeState = useCallback(
        (noteTitle: string, doc: unknown) =>
            JSON.stringify({
                title: noteTitle.trim() || "Untitled Note",
                content: doc,
            }),
        []
    )

    const syncDirtyState = useCallback(
        (noteTitle: string, doc: unknown) => {
            const nextSnapshot = serializeState(noteTitle, doc)
            setIsDirty(nextSnapshot !== lastSavedSnapshotRef.current)
        },
        [serializeState]
    )

    // Load existing note if ?noteId=... is present, and refresh note quota
    useEffect(() => {
        let active = true

        async function loadNoteAndQuota() {
            setError(null)

            if (queryNoteId) {
                setIsLoadingNote(true)
                try {
                    const { data } = await api.get<NoteApiResponse>(`/notes/${queryNoteId}`)
                    if (active && data.data) {
                        const loadedTitle = data.data.title || "Untitled Note"
                        const loadedBlocks =
                            Array.isArray(data.data.content) && data.data.content.length > 0
                                ? data.data.content
                                : [{ type: "paragraph" as const, content: "" }]

                        setNoteId(data.data._id)
                        setTitle(loadedTitle)
                        setDraftTitle(loadedTitle)
                        editor.replaceBlocks(editor.document, loadedBlocks)

                        lastSavedSnapshotRef.current = serializeState(loadedTitle, editor.document)
                        setIsDirty(false)
                    }
                } catch {
                    if (active) {
                        setError("Could not load the requested note.")
                    }
                } finally {
                    if (active) {
                        setIsLoadingNote(false)
                    }
                }
            } else {
                setNoteId(null)
                lastSavedSnapshotRef.current = serializeState(currentTitleRef.current, editor.document)
                setIsDirty(false)
            }

            try {
                const { data } = await api.get<{ quota?: NoteQuota }>("/notes")
                if (active && data.quota) {
                    setQuota(data.quota)
                }
            } catch {
                // Ignore quota fetch failure on initial mount
            }
        }

        loadNoteAndQuota()
        return () => {
            active = false
        }
    }, [queryNoteId, editor, serializeState])

    useEffect(() => {
        if (isEditingTitle) {
            titleInputRef.current?.focus()
            titleInputRef.current?.select()
        }
    }, [isEditingTitle])

    function startEditingTitle() {
        setDraftTitle(title)
        setIsEditingTitle(true)
    }

    function commitTitle() {
        const cleaned = draftTitle.trim() || "Untitled Note"
        setTitle(cleaned)
        setDraftTitle(cleaned)
        setIsEditingTitle(false)
        syncDirtyState(cleaned, editor.document)
    }

    function cancelEditingTitle() {
        setDraftTitle(title)
        setIsEditingTitle(false)
    }

    function handleTitleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") {
            e.preventDefault()
            commitTitle()
        } else if (e.key === "Escape") {
            e.preventDefault()
            cancelEditingTitle()
        }
    }

    // Update live word count and dirty status when document changes
    useEffect(() => {
        function computeWords() {
            const text = editor.document
                .map((block) => {
                    if (!Array.isArray(block.content)) return ""
                    return block.content
                        .map((item) => ("text" in item ? item.text : ""))
                        .join("")
                })
                .join(" ")
                .trim()

            setWordCount(text ? text.split(/\s+/).length : 0)
        }

        computeWords()
        return editor.onChange(() => {
            computeWords()
            syncDirtyState(currentTitleRef.current, editor.document)
        })
    }, [editor, syncDirtyState])

    // Handle Tab / Shift+Tab for list nesting AND 2-space tab insertion inside code snippets
    function handleEditorKeyDown(e: KeyboardEvent<HTMLDivElement>) {
        if (e.key !== "Tab") return

        const currentBlock = editor.getTextCursorPosition().block

        if (currentBlock.type === "codeBlock") {
            e.preventDefault()
            editor.insertInlineContent([{ type: "text", text: "  ", styles: {} }])
            return
        }

        e.preventDefault()
        if (e.shiftKey) {
            if (editor.canUnnestBlock()) {
                editor.unnestBlock()
            }
        } else if (editor.canNestBlock()) {
            editor.nestBlock()
        }
    }

    function applyFontFamily(fontValue: string) {
        setSelectedFont(fontValue)
        editor.focus()
        if (fontValue === "inherit") {
            editor.removeStyles({ fontFamily: "" })
        } else {
            editor.addStyles({ fontFamily: fontValue })
        }
    }

    function applyFontSize(sizeValue: string) {
        setSelectedSize(sizeValue)
        editor.focus()
        if (sizeValue === "16px") {
            editor.removeStyles({ fontSize: "" })
        } else {
            editor.addStyles({ fontSize: sizeValue })
        }
    }

    function toggleInlineStyle(style: "bold" | "italic" | "underline" | "strike" | "code") {
        editor.focus()
        editor.toggleStyles({ [style]: true })
    }

    function setBlockType(
        type: "paragraph" | "heading" | "bulletListItem" | "numberedListItem" | "checkListItem" | "quote",
        props?: Record<string, unknown>
    ) {
        editor.focus()
        const currentBlock = editor.getTextCursorPosition().block
        editor.updateBlock(currentBlock, {
            type: type as never,
            props: props as never,
        })
    }

    function setTextAlignment(alignment: "left" | "center" | "right") {
        editor.focus()
        const currentBlock = editor.getTextCursorPosition().block
        editor.updateBlock(currentBlock, {
            props: { textAlignment: alignment } as never,
        })
    }

    function insertBlockAfter(
        type: "codeBlock" | "table" | "divider",
        props?: Record<string, unknown>
    ) {
        editor.focus()
        const currentBlock = editor.getTextCursorPosition().block
        editor.insertBlocks(
            [
                {
                    type: type as never,
                    props: props as never,
                },
            ],
            currentBlock,
            "after"
        )
    }

    function handleNewNote() {
        const freshTitle = "Untitled Note"
        const freshBlocks = [{ type: "paragraph" as const, content: "" }]
        setNoteId(null)
        setTitle(freshTitle)
        setDraftTitle(freshTitle)
        setError(null)
        setSavedNotice(null)
        editor.replaceBlocks(editor.document, freshBlocks)
        lastSavedSnapshotRef.current = serializeState(freshTitle, editor.document)
        setIsDirty(false)
        setSearchParams({})
    }

    async function handleSaveNote() {
        if (!isDirty || isSaving || isLoadingNote) return

        setIsSaving(true)
        setError(null)
        setSavedNotice(null)

        const cleanTitle = title.trim() || "Untitled Note"
        const payload = {
            title: cleanTitle,
            content: editor.document,
        }

        try {
            if (noteId) {
                const { data } = await api.put<NoteApiResponse>(`/notes/${noteId}`, payload)
                if (data.data?._id) {
                    setNoteId(data.data._id)
                }
                lastSavedSnapshotRef.current = serializeState(cleanTitle, editor.document)
                setIsDirty(false)
                setSavedNotice("Updated note")
            } else {
                const { data } = await api.post<NoteApiResponse>("/notes", payload)
                if (data.data?._id) {
                    setNoteId(data.data._id)
                    setSearchParams({ noteId: data.data._id })
                }
                if (data.quota) {
                    setQuota(data.quota)
                }
                lastSavedSnapshotRef.current = serializeState(cleanTitle, editor.document)
                setIsDirty(false)
                setSavedNotice("Saved new note")
            }
            setTimeout(() => setSavedNotice(null), 2500)
        } catch (err) {
            const axiosErr = err as AxiosError<{ error?: string; quota?: NoteQuota }>
            if (axiosErr.response?.status === 429) {
                if (axiosErr.response.data?.quota) {
                    setQuota(axiosErr.response.data.quota)
                }
                setError(
                    axiosErr.response.data?.error ??
                    "Note limit reached for your plan. Delete an existing note or upgrade."
                )
            } else {
                setError(axiosErr.response?.data?.error ?? "Could not save note. Please try again.")
            }
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6 py-4">
            {/* Separated Page Header with Click-to-Edit Note Title */}
            <div className="flex flex-col justify-between gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                        <p className="text-sm font-medium text-primary">Workspace Notes</p>
                        {quota && (
                            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                                {quota.limit === null
                                    ? `${quota.used} notes (${quota.plan} · Unlimited)`
                                    : `${quota.used} / ${quota.limit} notes (${quota.plan})`}
                            </span>
                        )}
                    </div>

                    {isEditingTitle ? (
                        <input
                            ref={titleInputRef}
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onBlur={commitTitle}
                            onKeyDown={handleTitleKeyDown}
                            placeholder="Untitled Note"
                            aria-label="Edit Note Title"
                            className="w-full rounded-lg border border-input bg-background px-2.5 py-1 text-2xl font-bold tracking-tight text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-3xl"
                        />
                    ) : (
                        <button
                            type="button"
                            onClick={startEditingTitle}
                            title="Click to rename note"
                            className="group -ml-2 inline-flex max-w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-muted/60"
                        >
                            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
                                {title}
                            </h1>
                            <Pencil className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                    )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {savedNotice && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                            <Check className="h-3.5 w-3.5" />
                            {savedNotice}
                        </span>
                    )}
                    <Button variant="outline" size="sm" className="gap-1.5">
                        <Link to="/notes-list" className="inline-flex items-center gap-1.5">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Notes List</span>
                        </Link>
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleNewNote}
                        className="gap-1.5"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>New</span>
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={handleSaveNote}
                        disabled={!isDirty || isSaving || isLoadingNote}
                        className="gap-1.5"
                    >
                        <Save className="h-3.5 w-3.5" />
                        <span>
                            {isSaving
                                ? "Saving..."
                                : noteId
                                    ? isDirty
                                        ? "Update Note"
                                        : "Saved"
                                    : "Save Note"}
                        </span>
                    </Button>
                </div>
            </div>

            {error && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    <span>{error}</span>
                    <Link to="/pricing" className="font-medium underline underline-offset-4">
                        View Plans
                    </Link>
                </div>
            )}

            {/* Sticky Formatting Toolbar */}
            <div className="sticky top-18 z-20 flex flex-wrap items-center gap-1.5 rounded-xl border border-border/60 bg-card/95 p-2 shadow-sm backdrop-blur">
                {/* Undo / Redo */}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => editor.undo()}
                    title="Undo"
                    className="h-8 w-8"
                >
                    <Undo2 className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => editor.redo()}
                    title="Redo"
                    className="h-8 w-8"
                >
                    <Redo2 className="h-4 w-4" />
                </Button>

                <div className="mx-1 h-5 w-px bg-border/60" />

                {/* Font Family & Size */}
                <div className="flex items-center gap-1.5">
                    <Type className="ml-1 h-3.5 w-3.5 text-muted-foreground" />
                    <select
                        aria-label="Font Family"
                        value={selectedFont}
                        onChange={(e) => applyFontFamily(e.target.value)}
                        className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {FONT_OPTIONS.map((font) => (
                            <option key={font.value} value={font.value}>
                                {font.label}
                            </option>
                        ))}
                    </select>
                </div>

                <select
                    aria-label="Font Size"
                    value={selectedSize}
                    onChange={(e) => applyFontSize(e.target.value)}
                    className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    {FONT_SIZE_OPTIONS.map((size) => (
                        <option key={size.value} value={size.value}>
                            {size.label}
                        </option>
                    ))}
                </select>

                <div className="mx-1 h-5 w-px bg-border/60" />

                {/* Headings & Paragraph */}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("paragraph")}
                    title="Normal Text"
                    className="h-8 w-8"
                >
                    <Pilcrow className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("heading", { level: 1 })}
                    title="Heading 1"
                    className="h-8 w-8"
                >
                    <Heading1 className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("heading", { level: 2 })}
                    title="Heading 2"
                    className="h-8 w-8"
                >
                    <Heading2 className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("heading", { level: 3 })}
                    title="Heading 3"
                    className="h-8 w-8"
                >
                    <Heading3 className="h-4 w-4" />
                </Button>

                <div className="mx-1 h-5 w-px bg-border/60" />

                {/* Inline Styles */}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleInlineStyle("bold")}
                    title="Bold (Ctrl+B)"
                    className="h-8 w-8"
                >
                    <Bold className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleInlineStyle("italic")}
                    title="Italic (Ctrl+I)"
                    className="h-8 w-8"
                >
                    <Italic className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleInlineStyle("underline")}
                    title="Underline (Ctrl+U)"
                    className="h-8 w-8"
                >
                    <Underline className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleInlineStyle("strike")}
                    title="Strikethrough"
                    className="h-8 w-8"
                >
                    <Strikethrough className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleInlineStyle("code")}
                    title="Inline Code"
                    className="h-8 w-8"
                >
                    <Code className="h-4 w-4" />
                </Button>

                <div className="mx-1 h-5 w-px bg-border/60" />

                {/* Lists: Bullet (ul), Ordered (ol), Checklist, Indent / Outdent */}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("bulletListItem")}
                    title="Bullet List (ul)"
                    className="h-8 w-8"
                >
                    <List className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("numberedListItem")}
                    title="Numbered List (ol)"
                    className="h-8 w-8"
                >
                    <ListOrdered className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("checkListItem", { checked: false })}
                    title="Checklist"
                    className="h-8 w-8"
                >
                    <CheckSquare className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                        editor.focus()
                        if (editor.canNestBlock()) editor.nestBlock()
                    }}
                    title="Indent / Nest (Tab)"
                    className="h-8 w-8"
                >
                    <Indent className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                        editor.focus()
                        if (editor.canUnnestBlock()) editor.unnestBlock()
                    }}
                    title="Outdent / Un-nest (Shift+Tab)"
                    className="h-8 w-8"
                >
                    <Outdent className="h-4 w-4" />
                </Button>

                <div className="mx-1 h-5 w-px bg-border/60" />

                {/* Alignment */}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setTextAlignment("left")}
                    title="Align Left"
                    className="h-8 w-8"
                >
                    <AlignLeft className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setTextAlignment("center")}
                    title="Align Center"
                    className="h-8 w-8"
                >
                    <AlignCenter className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setTextAlignment("right")}
                    title="Align Right"
                    className="h-8 w-8"
                >
                    <AlignRight className="h-4 w-4" />
                </Button>

                <div className="mx-1 h-5 w-px bg-border/60" />

                {/* Blocks: Quote, Table, Divider, Code Snippet */}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setBlockType("quote")}
                    title="Blockquote"
                    className="h-8 w-8"
                >
                    <Quote className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => insertBlockAfter("table")}
                    title="Insert Table"
                    className="h-8 w-8"
                >
                    <Table className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => insertBlockAfter("divider")}
                    title="Horizontal Divider"
                    className="h-8 w-8"
                >
                    <Minus className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => insertBlockAfter("codeBlock", { language: "javascript" })}
                    className="h-8 gap-1.5 text-xs"
                >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Code</span>
                </Button>
            </div>

            {/* Clean Editor-Only Document Card */}
            <div
                onKeyDown={handleEditorKeyDown}
                className="min-h-[65vh] rounded-xl border border-border/60 bg-card px-6 py-8 text-card-foreground shadow-sm sm:px-12"
            >
                {isLoadingNote ? (
                    <p className="text-sm text-muted-foreground">Loading note...</p>
                ) : (
                    <BlockNoteView editor={editor} theme="light" formattingToolbar={false} />
                )}
            </div>

            {/* Subtle Footer Bar */}
            <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
                <span>Tip: Type / for commands, Tab to indent lists or insert spaces in code blocks</span>
                <span>
                    {wordCount} {wordCount === 1 ? "word" : "words"}
                </span>
            </div>
        </div>
    )
}