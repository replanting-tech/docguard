
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator 
} from '@/components/ui/dropdown-menu';
import { User, Settings, CreditCard, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useUsage } from '@/hooks/useUsage';
import { AuthModal } from './AuthModal';
import { PricingModal } from './PricingModal';

export const UserMenu = () => {
  const { user, signOut } = useAuth();
  const { usage } = useUsage();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);

  if (!user) {
    return (
      <>
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <p className="text-sm text-slate-400">Analisis tersisa</p>
            <p className="text-lg font-bold text-white">
              {usage ? usage.remainingAnalyses : 2} / 2
            </p>
          </div>
          <Button 
            onClick={() => setAuthModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Masuk / Daftar
          </Button>
        </div>
        <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      </>
    );
  }

  return (
    <>
      <div className="flex items-center space-x-4">
        <div className="text-right">
          <p className="text-sm text-slate-400">
            Paket {usage?.planName} - Analisis tersisa
          </p>
          <p className="text-lg font-bold text-white">
            {usage?.remainingAnalyses === Infinity 
              ? '∞' 
              : `${usage?.remainingAnalyses || 0} / ${usage?.monthlyLimit || 0}`
            }
          </p>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="border-slate-600 bg-slate-700">
              <User className="h-4 w-4 mr-2" />
              {user.email}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-slate-800 border-slate-700 text-white">
            <DropdownMenuItem className="hover:bg-slate-700">
              <Settings className="h-4 w-4 mr-2" />
              Pengaturan
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => setPricingModalOpen(true)}
              className="hover:bg-slate-700"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Upgrade Paket
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-slate-600" />
            <DropdownMenuItem 
              onClick={signOut}
              className="hover:bg-slate-700 text-red-400"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <PricingModal open={pricingModalOpen} onOpenChange={setPricingModalOpen} />
    </>
  );
};
