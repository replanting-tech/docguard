
import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

interface UsageData {
  currentUsage: number;
  monthlyLimit: number;
  planName: string;
  remainingAnalyses: number;
}

export const useUsage = () => {
  const { user } = useAuth();
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUsage = async () => {
    if (!user) {
      // For anonymous users, use session storage
      const sessionId = sessionStorage.getItem('docguard_session') || 
        (() => {
          const id = Math.random().toString(36).substring(7);
          sessionStorage.setItem('docguard_session', id);
          return id;
        })();

      const { count } = await supabase
        .from('document_analyses')
        .select('*', { count: 'exact', head: true })
        .eq('session_id', sessionId);

      setUsage({
        currentUsage: count || 0,
        monthlyLimit: 2, // Anonymous users get 2 free analyses
        planName: 'Anonymous',
        remainingAnalyses: Math.max(0, 2 - (count || 0)),
      });
      setLoading(false);
      return;
    }

    // For authenticated users
    const { data: subscription } = await supabase
      .from('user_subscriptions')
      .select(`
        *,
        subscription_plans (
          name,
          monthly_analysis_limit
        )
      `)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (subscription) {
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
      const { count } = await supabase
        .from('document_analyses')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', `${currentMonth}-01`);

      const limit = subscription.subscription_plans.monthly_analysis_limit;
      setUsage({
        currentUsage: count || 0,
        monthlyLimit: limit === -1 ? Infinity : limit,
        planName: subscription.subscription_plans.name,
        remainingAnalyses: limit === -1 ? Infinity : Math.max(0, limit - (count || 0)),
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsage();
  }, [user]);

  const recordAnalysis = async (fileName: string, riskScore: number, analysisResult: any) => {
    const sessionId = sessionStorage.getItem('docguard_session');
    
    await supabase
      .from('document_analyses')
      .insert({
        user_id: user?.id,
        session_id: user ? null : sessionId,
        file_name: fileName,
        risk_score: riskScore,
        status: 'completed',
        analysis_result: analysisResult,
      });

    // Refresh usage after recording
    fetchUsage();
  };

  return { usage, loading, recordAnalysis, refreshUsage: fetchUsage };
};
