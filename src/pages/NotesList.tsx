import { useEffect, useState, type MouseEvent } from "react"
import { Link, useSearchParams } from "react-router-dom"
import type { AxiosError } from "axios"
import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    FileText,
    Pencil,
    Plus,
    Trash2,
} from "lucide-react"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"

interface NoteListItem {
    _id: string
    title: string
    createdAt: string
    updatedAt: string
}

interface PaginationMeta {
    page: number
    limit: number
    totalNotes: number
    totalPages: number
    hasPrevPage: boolean
    hasNextPage: boolean
}

interface NoteQuota {
    plan: string
    used: number
    limit: number | null
    remaining: number | null
}

interface NotesListResponse {
    status?: boolean
    error?: string
    data?: NoteListItem[]
    pagination?: PaginationMeta
    quota?: NoteQuota
}

const PAGE_SIZE = 6

export function NotesList() {
    const [searchParams, setSearchParams] = useSearchParams()
    const currentPage = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1)

    const [notes, setNotes] = useState<NoteListItem[]>([])
    const [pagination, setPagination] = useState<PaginationMeta>({
        page: currentPage,
        limit: PAGE_SIZE,
        totalNotes: 0,
        totalPages: 1,
        hasPrevPage: false,
        hasNextPage: false,
    })
    const [quota, setQuota] = useState<NoteQuota | null>(null)
    const [loading, setLoading] = useState(true)
    const [noteToDelete, setNoteToDelete] = useState<NoteListItem | null>(null)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    async function fetchNotes(targetPage: number) {
        setLoading(true)
        setError(null)

        try {
            const { data } = await api.get<NotesListResponse>("/notes", {
                params: { page: targetPage, limit: PAGE_SIZE },
            })

            setNotes(Array.isArray(data.data) ? data.data : [])
            if (data.pagination) {
                setPagination(data.pagination)
            }
            if (data.quota) {
                setQuota(data.quota)
            }
        } catch (err) {
            const axiosErr = err as AxiosError<{ error?: string }>
            setError(axiosErr.response?.data?.error ?? "Failed to load notes.")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchNotes(currentPage)
    }, [currentPage])

    function goToPage(nextPage: number) {
        const clamped = Math.min(Math.max(1, nextPage), pagination.totalPages || 1)
        setSearchParams(clamped === 1 ? {} : { page: String(clamped) })
    }

    async function handleConfirmDelete() {
        if (!noteToDelete) return

        const targetId = noteToDelete._id
        setDeletingId(targetId)
        setError(null)

        try {
            await api.delete(`/notes/${targetId}`)
            setNoteToDelete(null)

            const isLastItemOnPage = notes.length === 1 && currentPage > 1
            if (isLastItemOnPage) {
                goToPage(currentPage - 1)
            } else {
                await fetchNotes(currentPage)
            }
        } catch (err) {
            const axiosErr = err as AxiosError<{ error?: string }>
            setError(axiosErr.response?.data?.error ?? "Failed to delete note.")
            setNoteToDelete(null)
        } finally {
            setDeletingId(null)
        }
    }

    const isAtNoteLimit =
        quota !== null && quota.limit !== null && quota.used >= quota.limit

    return (
        <div className="mx-auto max-w-5xl space-y-6 py-4">
            {/* Page Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end">
                <div className="space-y-1">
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
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">My Notes</h1>
                    <p className="text-sm text-muted-foreground">
                        Create new notes and manage your workspace note quota.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" className="gap-1.5">
                        <Link to="/link-board" className="inline-flex items-center gap-1.5">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Link Board</span>
                        </Link>
                    </Button>

                    {isAtNoteLimit ? (
                        <Button size="sm" variant="outline" className="gap-1.5">
                            <Link to="/pricing" className="inline-flex items-center gap-1.5">
                                <span>Upgrade to Create More</span>
                            </Link>
                        </Button>
                    ) : (
                        <Button size="sm" className="gap-1.5">
                            <Link to="/notes" className="inline-flex items-center gap-1.5">
                                <Plus className="h-4 w-4" />
                                <span>Create Note</span>
                            </Link>
                        </Button>
                    )}
                </div>
            </div>

            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    {error}
                </div>
            )}

            {/* Notes List Container */}
            <div className="rounded-xl border border-border/60 bg-card text-card-foreground shadow-sm">
                {loading ? (
                    <div className="divide-y divide-border/60">
                        {Array.from({ length: 3 }).map((_, idx) => (
                            <div key={idx} className="flex items-center justify-between px-6 py-4">
                                <div className="space-y-2">
                                    <div className="h-4 w-48 animate-pulse rounded bg-muted" />
                                    <div className="h-3 w-32 animate-pulse rounded bg-muted" />
                                </div>
                                <div className="h-8 w-20 animate-pulse rounded bg-muted" />
                            </div>
                        ))}
                    </div>
                ) : notes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <FileText className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-base font-semibold text-foreground">No notes yet</h2>
                            <p className="text-sm text-muted-foreground">
                                Create your first note with headings, lists, code snippets, and custom fonts.
                            </p>
                        </div>
                        <Button size="sm" className="mt-1 gap-1.5">
                            <Link to="/notes" className="inline-flex items-center gap-1.5">
                                <Plus className="h-4 w-4" />
                                <span>Create Note</span>
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <div className="divide-y divide-border/60">
                        {notes.map((note) => (
                            <div
                                key={note._id}
                                className="flex flex-col justify-between gap-3 px-6 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center"
                            >
                                <div className="min-w-0 space-y-1">
                                    <Link
                                        to={`/notes?noteId=${note._id}`}
                                        className="block truncate text-base font-semibold text-foreground transition-colors hover:text-primary"
                                    >
                                        {note.title || "Untitled Note"}
                                    </Link>
                                    <p className="text-xs text-muted-foreground">
                                        Updated{" "}
                                        {new Date(note.updatedAt).toLocaleDateString(undefined, {
                                            year: "numeric",
                                            month: "short",
                                            day: "numeric",
                                        })}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <Button variant="outline" size="sm" className="gap-1.5">
                                        <Link
                                            to={`/notes?noteId=${note._id}`}
                                            className="inline-flex items-center gap-1.5"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            <span>Edit</span>
                                        </Link>
                                    </Button>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setNoteToDelete(note)}
                                        disabled={deletingId === note._id}
                                        aria-label={`Delete ${note.title}`}
                                        className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        <span>{deletingId === note._id ? "Deleting..." : "Delete"}</span>
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Pagination Footer */}
            {!loading && pagination.totalNotes > 0 && (
                <div className="flex flex-col items-center justify-between gap-3 px-1 text-xs text-muted-foreground sm:flex-row">
                    <span>
                        Showing{" "}
                        <strong className="font-medium text-foreground">
                            {(pagination.page - 1) * pagination.limit + 1}
                        </strong>{" "}
                        to{" "}
                        <strong className="font-medium text-foreground">
                            {Math.min(pagination.page * pagination.limit, pagination.totalNotes)}
                        </strong>{" "}
                        of <strong className="font-medium text-foreground">{pagination.totalNotes}</strong> notes
                    </span>

                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => goToPage(pagination.page - 1)}
                            disabled={!pagination.hasPrevPage}
                            className="h-8 gap-1 px-2.5"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            <span>Prev</span>
                        </Button>

                        {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                            <Button
                                key={pageNum}
                                type="button"
                                variant={pageNum === pagination.page ? "default" : "outline"}
                                size="sm"
                                onClick={() => goToPage(pageNum)}
                                className="h-8 w-8 p-0 text-xs"
                            >
                                {pageNum}
                            </Button>
                        ))}

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => goToPage(pagination.page + 1)}
                            disabled={!pagination.hasNextPage}
                            className="h-8 gap-1 px-2.5"
                        >
                            <span>Next</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Shadcn AlertDialog Delete Confirmation */}
            <AlertDialog
                open={Boolean(noteToDelete)}
                onOpenChange={(open: boolean) => {
                    if (!open && !deletingId) {
                        setNoteToDelete(null)
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete note?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone and will free up a note slot. Are you sure you want to
                            delete{" "}
                            <strong className="font-semibold text-foreground">
                                {noteToDelete?.title || "Untitled Note"}
                            </strong>
                            ?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={Boolean(deletingId)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={Boolean(deletingId)}
                            onClick={(e: MouseEvent<HTMLButtonElement>) => {
                                e.preventDefault()
                                handleConfirmDelete()
                            }}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deletingId ? "Deleting..." : "Delete Note"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}