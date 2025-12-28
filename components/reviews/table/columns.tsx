"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Star, MessageCircle, Clock, MoreHorizontal } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface ReviewTableRow {
  id: string;
  googleReviewId: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  starRating: number;
  comment: string | null;
  reply: string | null;
  isReplied: boolean | null;
  reviewDate: Date;
  locationId: string;
  locationName: string;
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return diffMins <= 1 ? "Just now" : `${diffMins} mins ago`;
    }
    return diffHours === 1 ? "1 hour ago" : `${diffHours} hours ago`;
  }
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i < rating
              ? "fill-yellow-400 text-yellow-400"
              : "fill-muted text-muted"
          }`}
        />
      ))}
    </div>
  );
}

function ReviewerCell({ row }: { row: ReviewTableRow }) {
  const initials = row.reviewerName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-8 w-8">
        <AvatarImage 
          src={row.reviewerPhotoUrl ?? undefined} 
          alt={row.reviewerName}
          onError={(e) => {
            // Hide image on error, fallback will show
            e.currentTarget.style.display = 'none';
          }}
        />
        <AvatarFallback className="bg-muted text-xs">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col">
        <span className="font-medium text-sm">{row.reviewerName}</span>
        <span className="text-xs text-muted-foreground">{row.locationName}</span>
      </div>
    </div>
  );
}

function CommentCell({ comment }: { comment: string | null }) {
  if (!comment) {
    return <span className="text-muted-foreground italic text-sm">No comment</span>;
  }

  const truncated = comment.length > 100 ? `${comment.slice(0, 100)}...` : comment;
  const needsTruncation = comment.length > 100;

  if (needsTruncation) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="text-sm cursor-help">{truncated}</span>
        </TooltipTrigger>
        <TooltipContent className="max-w-sm">
          <p className="text-sm">{comment}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return <span className="text-sm">{comment}</span>;
}

interface ColumnsProps {
  onReply: (review: ReviewTableRow) => void;
}

export function getColumns({ onReply }: ColumnsProps): ColumnDef<ReviewTableRow>[] {
  return [
    {
      accessorKey: "isReplied",
      header: "Status",
      cell: ({ row }) => {
        const isReplied = row.getValue("isReplied") as boolean | null;
        return (
          <Badge
            variant={isReplied ? "default" : "secondary"}
            className={
              isReplied
                ? "bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-500/20"
                : "bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 border-yellow-500/20"
            }
          >
            {isReplied ? (
              <>
                <MessageCircle className="mr-1 h-3 w-3" />
                Replied
              </>
            ) : (
              <>
                <Clock className="mr-1 h-3 w-3" />
                Pending
              </>
            )}
          </Badge>
        );
      },
      filterFn: (row, id, value) => {
        if (value === "all") return true;
        const isReplied = row.getValue(id) as boolean | null;
        if (value === "replied") return isReplied === true;
        if (value === "pending") return !isReplied;
        return true;
      },
    },
    {
      accessorKey: "reviewerName",
      header: "Reviewer",
      cell: ({ row }) => <ReviewerCell row={row.original} />,
    },
    {
      accessorKey: "starRating",
      header: "Rating",
      cell: ({ row }) => {
        const rating = row.getValue("starRating") as number;
        return <StarRating rating={rating} />;
      },
      filterFn: (row, id, value) => {
        if (value === "all") return true;
        const rating = row.getValue(id) as number;
        return rating === Number(value);
      },
    },
    {
      accessorKey: "comment",
      header: "Comment",
      cell: ({ row }) => (
        <div className="max-w-[300px]">
          <CommentCell comment={row.getValue("comment")} />
        </div>
      ),
    },
    {
      accessorKey: "reviewDate",
      header: "Date",
      cell: ({ row }) => {
        const date = row.getValue("reviewDate") as Date;
        return (
          <span className="text-sm text-muted-foreground">
            {formatRelativeTime(date)}
          </span>
        );
      },
    },
    {
      accessorKey: "locationName",
      header: "Location",
      enableHiding: true,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const review = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Open menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onReply(review)}>
                <MessageCircle className="mr-2 h-4 w-4" />
                {review.isReplied ? "Edit Reply" : "Reply"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
}
