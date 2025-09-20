
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface PricingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  features: string[];
  monthly_analysis_limit: number;
}

export const PricingModal = ({ open, onOpenChange }: PricingModalProps) => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('price');

    if (error) {
      console.error('Error fetching plans:', error);
    } else {
      // Transform the data to match our Plan interface, ensuring features is a string array
      const transformedPlans = data?.map(plan => ({
        ...plan,
        features: Array.isArray(plan.features) ? plan.features.filter((f): f is string => typeof f === 'string') : []
      })) || [];
      setPlans(transformedPlans);
    }
    setLoading(false);
  };

  const handleSelectPlan = async (planId: string, planName: string, price: number) => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please login to subscribe to a plan.",
        variant: "destructive"
      });
      return;
    }

    if (price === 0) {
      // Free plan - just update subscription
      await updateUserSubscription(planId);
      return;
    }

    setProcessingPayment(planId);

    try {
      // Call Stripe checkout edge function
      const { data, error } = await supabase.functions.invoke('create-stripe-checkout', {
        body: { 
          planId: planId,
          planName: planName,
          price: price
        }
      });

      if (error) throw error;

      if (data?.url) {
        // Open Stripe checkout in a new tab
        window.open(data.url, '_blank');
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: "Payment Error",
        description: "Failed to process payment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setProcessingPayment(null);
    }
  };

  const updateUserSubscription = async (planId: string) => {
    try {
      const { error } = await supabase
        .from('user_subscriptions')
        .update({ 
          plan_id: planId,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "Plan Updated",
        description: "Your subscription plan has been updated successfully.",
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Subscription update error:', error);
      toast({
        title: "Update Failed",
        description: "Failed to update subscription. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-4xl">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">Pilih Paket Berlangganan</DialogTitle>
        </DialogHeader>

        <div className="grid md:grid-cols-3 gap-6 mt-6">
          {plans.map((plan) => (
            <Card key={plan.id} className="bg-slate-700 border-slate-600">
              <CardHeader className="text-center">
                <CardTitle className="text-white">{plan.name}</CardTitle>
                <div className="text-3xl font-bold text-blue-400">
                  ${plan.price}
                  <span className="text-sm text-slate-400">/bulan</span>
                </div>
                <Badge variant={plan.name === 'Pro' ? 'default' : 'outline'}>
                  {plan.monthly_analysis_limit === -1 
                    ? 'Unlimited' 
                    : `${plan.monthly_analysis_limit} analisis/bulan`
                  }
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center space-x-2">
                      <Check className="h-4 w-4 text-green-400" />
                      <span className="text-slate-300">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button 
                  onClick={() => handleSelectPlan(plan.id, plan.name, plan.price)}
                  className="w-full"
                  variant={plan.name === 'Pro' ? 'default' : 'outline'}
                  disabled={processingPayment === plan.id}
                >
                  {processingPayment === plan.id ? 'Processing...' : 
                   plan.price === 0 ? 'Pilih Gratis' : 'Berlangganan'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
