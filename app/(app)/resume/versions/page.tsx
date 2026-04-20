"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontalIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatDate } from "@/lib/date"

type ResumeVersion = {
  id: string
  version: string
  createdAt: string
  appliedAt: string
}

const data: ResumeVersion[] = [
  {
    id: "1",
    version: "V1.0",
    createdAt: "2026-04-14",
    appliedAt: "Google",
  },
  {
    id: "2",
    version: "V1.1",
    createdAt: "2026-04-16",
    appliedAt: "Stripe",
  },
  {
    id: "3",
    version: "V1.2",
    createdAt: "2026-04-18",
    appliedAt: "Airbnb",
  },
  {
    id: "4",
    version: "V1.3",
    createdAt: "2026-04-20",
    appliedAt: "Google",
  },
  {
    id: "5",
    version: "V2.0",
    createdAt: "2026-04-22",
    appliedAt: "Meta",
  },
  {
    id: "6",
    version: "V2.1",
    createdAt: "2026-04-24",
    appliedAt: "Stripe",
  },
]

const columns: ColumnDef<ResumeVersion>[] = [
  {
    accessorKey: "version",
    header: "Version",
  },
  {
    accessorKey: "createdAt",
    header: "Created At",
    cell: ({ row }) => {
      return <div>{formatDate(row.original.createdAt)}</div>
    },
  },
  {
    accessorKey: "appliedAt",
    header: "Applied At",
  },
  {
    id: "actions",
    header: () => <div className="text-right">Actions</div>,
    cell: ({ row }) => (
      <div className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8">
              <MoreHorizontalIcon />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Edit {row.original.version}</DropdownMenuItem>
            <DropdownMenuItem>Duplicate</DropdownMenuItem>
            <DropdownMenuItem>Compare</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
  },
]

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button asChild>
          <Link href="/resume/versions/create">Create Version</Link>
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={data}
        searchColumn="version"
        searchPlaceholder="Search by version..."
        filterColumn="appliedAt"
        filterLabel="companies"
        initialPageSize={5}
      />
    </div>
  )
}
