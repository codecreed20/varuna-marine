import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);

    if (req.method === "GET" && pathParts.includes("records")) {
      const shipId = url.searchParams.get("shipId");
      const year = url.searchParams.get("year");

      if (!shipId) {
        return new Response(
          JSON.stringify({ error: "shipId is required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      let query = supabase
        .from("bank_entries")
        .select("*")
        .eq("ship_id", shipId);

      if (year) {
        query = query.eq("year", parseInt(year));
      }

      const { data: entries, error } = await query;

      if (error) throw error;

      return new Response(
        JSON.stringify({ entries }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "POST" && pathParts.includes("bank")) {
      const body = await req.json();
      const { ship_id, year, amount } = body;

      if (!ship_id || !year || amount === undefined) {
        return new Response(
          JSON.stringify({ error: "ship_id, year, and amount are required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: cb, error: cbError } = await supabase
        .from("ship_compliance")
        .select("*")
        .eq("ship_id", ship_id)
        .eq("year", year)
        .maybeSingle();

      if (cbError) throw cbError;
      if (!cb) {
        return new Response(
          JSON.stringify({ error: "Compliance balance not found" }),
          {
            status: 404,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      if (cb.cb_gco2eq <= 0) {
        return new Response(
          JSON.stringify({ error: "Cannot bank negative or zero CB" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      if (amount > cb.cb_gco2eq) {
        return new Response(
          JSON.stringify({ error: "Amount exceeds available CB" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: bankEntry, error: bankError } = await supabase
        .from("bank_entries")
        .insert({
          ship_id,
          year,
          amount_gco2eq: amount,
          applied_amount: 0,
          remaining_amount: amount,
        })
        .select()
        .single();

      if (bankError) throw bankError;

      const newCB = cb.cb_gco2eq - amount;
      const { error: updateError } = await supabase
        .from("ship_compliance")
        .update({ cb_gco2eq: newCB })
        .eq("ship_id", ship_id)
        .eq("year", year);

      if (updateError) throw updateError;

      return new Response(
        JSON.stringify({
          success: true,
          cb_before: cb.cb_gco2eq,
          cb_after: newCB,
          banked_amount: amount,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "POST" && pathParts.includes("apply")) {
      const body = await req.json();
      const { ship_id, year, amount } = body;

      if (!ship_id || !year || amount === undefined) {
        return new Response(
          JSON.stringify({ error: "ship_id, year, and amount are required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: entries, error: entriesError } = await supabase
        .from("bank_entries")
        .select("*")
        .eq("ship_id", ship_id)
        .gt("remaining_amount", 0)
        .order("created_at", { ascending: true });

      if (entriesError) throw entriesError;

      const totalAvailable = entries.reduce(
        (sum, entry) => sum + entry.remaining_amount,
        0
      );

      if (amount > totalAvailable) {
        return new Response(
          JSON.stringify({ error: "Insufficient banked amount available" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: cb, error: cbError } = await supabase
        .from("ship_compliance")
        .select("*")
        .eq("ship_id", ship_id)
        .eq("year", year)
        .maybeSingle();

      if (cbError) throw cbError;
      if (!cb) {
        return new Response(
          JSON.stringify({ error: "Compliance balance not found" }),
          {
            status: 404,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      let remainingToApply = amount;
      for (const entry of entries) {
        if (remainingToApply <= 0) break;

        const toApply = Math.min(remainingToApply, entry.remaining_amount);
        const newApplied = entry.applied_amount + toApply;
        const newRemaining = entry.remaining_amount - toApply;

        await supabase
          .from("bank_entries")
          .update({
            applied_amount: newApplied,
            remaining_amount: newRemaining,
          })
          .eq("id", entry.id);

        remainingToApply -= toApply;
      }

      const newCB = cb.cb_gco2eq + amount;
      const { error: updateError } = await supabase
        .from("ship_compliance")
        .update({ cb_gco2eq: newCB })
        .eq("ship_id", ship_id)
        .eq("year", year);

      if (updateError) throw updateError;

      return new Response(
        JSON.stringify({
          success: true,
          cb_before: cb.cb_gco2eq,
          cb_after: newCB,
          applied_amount: amount,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Not found" }),
      {
        status: 404,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});