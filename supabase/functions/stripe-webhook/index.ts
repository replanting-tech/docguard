
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2023-10-16",
});

const cryptoProvider = Stripe.createSubtleCryptoProvider();

serve(async (req) => {
  const signature = req.headers.get("Stripe-Signature");
  const body = await req.text();
  
  let receivedEvent;
  try {
    receivedEvent = await stripe.webhooks.constructEventAsync(
      body,
      signature!,
      Deno.env.get("STRIPE_WEBHOOK_SECRET")!,
      undefined,
      cryptoProvider
    );
  } catch (err) {
    console.error(`Webhook signature verification failed.`, err.message);
    return new Response(`Webhook signature verification failed.`, { status: 400 });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  console.log(`Received event: ${receivedEvent.type}`);

  try {
    switch (receivedEvent.type) {
      case "checkout.session.completed": {
        const session = receivedEvent.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const planId = session.metadata?.plan_id;

        if (userId && planId) {
          // Update user subscription
          const { error } = await supabaseClient
            .from("user_subscriptions")
            .update({
              plan_id: planId,
              status: "active",
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);

          if (error) {
            console.error("Error updating subscription:", error);
          } else {
            console.log(`Updated subscription for user ${userId} to plan ${planId}`);
          }
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = receivedEvent.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Get customer email
        const customer = await stripe.customers.retrieve(customerId);
        if (customer && "email" in customer && customer.email) {
          const status = subscription.status === "active" ? "active" : "cancelled";
          
          const { error } = await supabaseClient
            .from("user_subscriptions")
            .update({
              status: status,
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", (await supabaseClient
              .from("profiles")
              .select("id")
              .eq("email", customer.email)
              .single()).data?.id);

          if (error) {
            console.error("Error updating subscription status:", error);
          }
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = receivedEvent.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Get customer email
        const customer = await stripe.customers.retrieve(customerId);
        if (customer && "email" in customer && customer.email) {
          // Revert to free plan
          const { data: freePlan } = await supabaseClient
            .from("subscription_plans")
            .select("id")
            .eq("name", "Free")
            .single();

          if (freePlan) {
            const { error } = await supabaseClient
              .from("user_subscriptions")
              .update({
                plan_id: freePlan.id,
                status: "active",
                updated_at: new Date().toISOString(),
              })
              .eq("user_id", (await supabaseClient
                .from("profiles")
                .select("id")
                .eq("email", customer.email)
                .single()).data?.id);

            if (error) {
              console.error("Error reverting to free plan:", error);
            }
          }
        }
        break;
      }
    }
  } catch (error) {
    console.error("Error processing webhook:", error);
    return new Response("Webhook processing failed", { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { "Content-Type": "application/json" },
    status: 200,
  });
});
