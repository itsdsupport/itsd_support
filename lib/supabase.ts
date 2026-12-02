"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && publicKey ? createClient(url, publicKey) : null;
  return client;
}

export type Service = {
  id: string;
  slug: string;
  name: string;
  description: string;
  instructions: string;
  position: number;
  is_active: boolean;
};

export type Ticket = {
  id: string;
  ticket_number: string;
  student_id: string;
  service_id: string | null;
  service_name?: string;
  status: "pending" | "done";
  created_at: string;
  service?: Pick<Service, "name" | "slug"> | null;
};
