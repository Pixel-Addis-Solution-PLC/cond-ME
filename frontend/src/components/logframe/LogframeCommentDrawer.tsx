import { useState } from "react";
import { X, Send, User, Clock, MessageSquare, Loader2, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useLogframeComments, useAddLogframeComment } from "../../hooks/useLogframe";
import type { LogframeComment } from "../../types";
import { cn } from "../../lib/utils";

// Shadcn UI
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";

interface LogframeCommentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  nodeId: string;
  nodeTitle: string;
}

export default function LogframeCommentDrawer({
  isOpen,
  onClose,
  nodeId,
  nodeTitle,
}: LogframeCommentDrawerProps) {
  const [newComment, setNewComment] = useState("");
  const { data: comments, isLoading, isError } = useLogframeComments(nodeId);
  const addComment = useAddLogframeComment();

  const handleSend = () => {
    if (!newComment.trim()) return;
    
    // Get user info for author attribution
    const userJson = localStorage.getItem("user");
    const user = userJson ? JSON.parse(userJson) : null;
    const author = user?.name || "Team Member";

    addComment.mutate(
      { nodeId, content: newComment, author },
      {
        onSuccess: () => setNewComment(""),
      }
    );
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[600px] border-l border-gray-100 flex flex-col h-full bg-white">
        <SheetHeader className="h-16 px-8 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#48c1cf]/10 text-[#48c1cf] flex items-center justify-center shrink-0">
             <MessageSquare size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col text-left">
            <SheetTitle className="text-xl font-bold text-gray-900 leading-none">
              Internal comments
            </SheetTitle>
            <p className="text-[10px] text-gray-400 font-medium mt-1">
               On: <span className="text-gray-600 font-semibold truncate max-w-[200px] inline-block align-bottom">{nodeTitle}</span>
            </p>
          </div>
        </SheetHeader>

        {/* Comments List */}
        <ScrollArea className="flex-1 px-8 py-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
              <Loader2 className="animate-spin" size={24} />
              <p className="text-xs font-bold">Loading conversation...</p>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 text-red-500">
              <AlertCircle size={48} />
              <p className="text-sm font-bold">Failed to load logframe</p>
            </div>
          ) : !comments || comments.length === 0 ? (
            <SheetHeader className="px-8 pt-8 pb-4 bg-white border-b border-gray-50 flex-row items-center gap-4 space-y-0">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <MessageSquare size={24} />
              </div>
              <div className="flex-1">
                <SheetTitle className="text-[10px] text-gray-400 font-bold mt-1">Activity discussion</SheetTitle>
                <h2 className="text-xl font-bold text-primary">Comments</h2>
              </div>
            </SheetHeader>
          ) : (
            <div className="space-y-8 pb-10">
              {comments.map((comment: LogframeComment) => (
                <div key={comment.id} className="group flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 border border-gray-50 group-hover:bg-[#48c1cf]/10 group-hover:text-[#48c1cf] transition-colors">
                      <User size={14} />
                    </div>
                    <div className="flex flex-col gap-0.5">
                     <span className="text-xs font-semibold text-gray-700">{comment.user?.name || "Team Member"}</span>
                     <div className="flex items-center gap-1.5 text-[9px] text-gray-400 font-medium">
                        <Clock size={10} />
                        {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                     </div>
                  </div>
                  </div>
                  <div className="relative ml-11">
                    <div className="absolute left-[-1.5rem] top-0 bottom-[-1.5rem] w-0.5 bg-gray-50 group-last:bg-transparent" />
                    <div className="p-4 bg-gray-50/50 rounded-2xl rounded-tl-none border border-gray-100/50 text-sm text-gray-600 font-medium leading-relaxed shadow-sm">
                      {comment.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Input area */}
        <div className="px-6 py-4 bg-white border-t border-gray-100 space-y-3 sticky bottom-0 z-10 shrink-0">
          <section className="space-y-2">
            <Textarea
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="min-h-[80px] border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-600 focus:border-[#48c1cf]/30 focus:ring-4 focus:ring-[#48c1cf]/5 transition-all resize-none bg-gray-50/30"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
          </section>
          
          <Button
            variant="brand"
            size="lg"
            onClick={handleSend}
            disabled={!newComment.trim() || addComment.isPending}
            className="w-full h-11"
          >
            {addComment.isPending ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <Send strokeWidth={2.5} size={16} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            )}
            <span>Send comment</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
