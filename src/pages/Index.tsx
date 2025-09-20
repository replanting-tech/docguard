
import { useState } from 'react';
import { Upload, Shield, AlertTriangle, CheckCircle, FileText, TrendingUp, Eye, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useUsage } from '@/hooks/useUsage';
import { UserMenu } from '@/components/UserMenu';
import { PricingModal } from '@/components/PricingModal';

interface AnalysisResult {
  riskScore: number;
  status: 'safe' | 'warning' | 'danger';
  extractedText: string;
  entities: {
    organizations: string[];
    domains: string[];
    swiftCodes: string[];
    amounts: string[];
  };
  riskIndicators: {
    category: string;
    severity: 'low' | 'medium' | 'high';
    description: string;
  }[];
  aiExplanation: string;
  fileName: string;
}

const Index = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const { toast } = useToast();
  const { usage, recordAnalysis } = useUsage();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check usage limits
    if (usage && usage.remainingAnalyses <= 0) {
      toast({
        title: "Batas Analisis Tercapai",
        description: "Upgrade akun Anda untuk melakukan analisis lebih banyak",
        variant: "destructive"
      });
      setPricingModalOpen(true);
      return;
    }

    if (!file.name.toLowerCase().match(/\.(pdf|doc|docx)$/)) {
      toast({
        title: "Format File Tidak Didukung",
        description: "Harap upload file PDF, DOC, atau DOCX",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    
    // Simulate file upload
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsUploading(false);
    setIsAnalyzing(true);

    // Simulate analysis process
    await new Promise(resolve => setTimeout(resolve, 4000));
    
    // Mock analysis result
    const mockResult: AnalysisResult = {
      riskScore: Math.floor(Math.random() * 60) + 20,
      status: Math.random() > 0.7 ? 'danger' : Math.random() > 0.4 ? 'warning' : 'safe',
      extractedText: "SWIFT MT103 CASH TRANSFER CONFIRMATION\n\nFrom: INTERNATIONAL BANKING CONSORTIUM LTD\nTo: RECIPIENT FINANCIAL SERVICES\nAmount: USD 2,500,000.00\nReference: IBC/MT103/2024/001\nSWIFT Code: IBCLUS33XXX\n\nThis document confirms the successful completion of wire transfer as per international banking protocols...",
      entities: {
        organizations: ["INTERNATIONAL BANKING CONSORTIUM LTD", "RECIPIENT FINANCIAL SERVICES"],
        domains: ["ibcbank-international.biz", "recipient-finance.com"],
        swiftCodes: ["IBCLUS33XXX", "RECPUS44XXX"],
        amounts: ["USD 2,500,000.00", "USD 50,000.00 (fee)"]
      },
      riskIndicators: [
        {
          category: "Domain Verification",
          severity: "high",
          description: "Domain 'ibcbank-international.biz' tidak terdaftar dalam database bank resmi"
        },
        {
          category: "SWIFT Code",
          severity: "medium", 
          description: "SWIFT Code IBCLUS33XXX tidak dapat diverifikasi dalam database resmi"
        },
        {
          category: "Language Pattern",
          severity: "low",
          description: "Penggunaan istilah teknis yang berlebihan tanpa konteks yang jelas"
        }
      ],
      aiExplanation: "Dokumen ini menunjukkan beberapa tanda peringatan potensial penipuan keuangan. Domain bank yang digunakan tidak terverifikasi dalam database resmi, dan SWIFT code yang tercantum tidak dapat dikonfirmasi. Pola bahasa yang digunakan mengikuti template umum dokumen penipuan 'advance fee fraud' dengan penggunaan istilah teknis berlebihan untuk memberikan kesan legitimasi. Disarankan untuk melakukan verifikasi tambahan sebelum melanjutkan transaksi apapun.",
      fileName: file.name
    };

    mockResult.status = mockResult.riskScore > 70 ? 'danger' : mockResult.riskScore > 40 ? 'warning' : 'safe';
    
    // Record the analysis
    await recordAnalysis(file.name, mockResult.riskScore, mockResult);
    
    setAnalysisResult(mockResult);
    setIsAnalyzing(false);
    
    toast({
      title: "Analisis Selesai",
      description: `Dokumen ${file.name} telah dianalisis`,
    });
  };

  const getRiskColor = (score: number) => {
    if (score > 70) return 'text-red-500';
    if (score > 40) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getRiskBadgeVariant = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">DocGuard.ai</h1>
                <p className="text-slate-400 text-sm">Advanced Document Fraud Detection</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className="text-green-400 border-green-400">
                MVP v1.0
              </Badge>
              <UserMenu />
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {!analysisResult ? (
          /* Upload Section */
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-white mb-4">
                Analisis Dokumen Keuangan & Legal
              </h2>
              <p className="text-slate-300 text-lg">
                Upload dokumen untuk deteksi potensi penipuan menggunakan AI
              </p>
              {usage && (
                <div className="mt-4 p-4 bg-slate-800/50 rounded-lg">
                  <p className="text-slate-300">
                    Sisa analisis bulan ini: <span className="font-bold text-blue-400">
                      {usage.remainingAnalyses === Infinity ? '∞' : usage.remainingAnalyses}
                    </span>
                  </p>
                  {usage.remainingAnalyses <= 0 && (
                    <Button 
                      onClick={() => setPricingModalOpen(true)}
                      className="mt-2 bg-green-600 hover:bg-green-700"
                    >
                      Upgrade untuk Analisis Lebih Banyak
                    </Button>
                  )}
                </div>
              )}
            </div>

            <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
              <CardContent className="p-8">
                <div className="border-2 border-dashed border-slate-600 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
                  <Upload className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Upload Dokumen
                  </h3>
                  <p className="text-slate-400 mb-4">
                    Mendukung PDF, DOC, DOCX (Max 10MB)
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileUpload}
                    disabled={isUploading || isAnalyzing || (usage && usage.remainingAnalyses <= 0)}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload">
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700" 
                      disabled={isUploading || isAnalyzing || (usage && usage.remainingAnalyses <= 0)}
                      asChild
                    >
                      <span className="cursor-pointer">
                        {isUploading ? 'Mengupload...' : isAnalyzing ? 'Menganalisis...' : 'Pilih File'}
                      </span>
                    </Button>
                  </label>
                </div>

                {(isUploading || isAnalyzing) && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-white">
                        {isUploading ? 'Mengupload dokumen...' : 'Menganalisis dokumen...'}
                      </span>
                      <span className="text-slate-400">
                        {isUploading ? '50%' : '75%'}
                      </span>
                    </div>
                    <Progress value={isUploading ? 50 : 75} className="h-2" />
                    <p className="text-slate-400 text-sm mt-2">
                      {isUploading ? 'Memproses file...' : 'Menjalankan OCR, NLP, dan validasi entitas...'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Features Preview */}
            <div className="grid md:grid-cols-3 gap-4 mt-8">
              <Card className="bg-slate-800/30 border-slate-700">
                <CardContent className="p-4 text-center">
                  <Eye className="h-8 w-8 text-blue-400 mx-auto mb-2" />
                  <h3 className="font-semibold text-white">OCR Analysis</h3>
                  <p className="text-slate-400 text-sm">Ekstraksi teks dari dokumen scan</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-800/30 border-slate-700">
                <CardContent className="p-4 text-center">
                  <TrendingUp className="h-8 w-8 text-green-400 mx-auto mb-2" />
                  <h3 className="font-semibold text-white">Risk Scoring</h3>
                  <p className="text-slate-400 text-sm">Penilaian risiko berbasis AI</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-800/30 border-slate-700">
                <CardContent className="p-4 text-center">
                  <Shield className="h-8 w-8 text-purple-400 mx-auto mb-2" />
                  <h3 className="font-semibold text-white">Entity Validation</h3>
                  <p className="text-slate-400 text-sm">Verifikasi institusi & domain</p>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          /* Analysis Results */
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Hasil Analisis</h2>
                <p className="text-slate-400">{analysisResult.fileName}</p>
              </div>
              <Button 
                variant="outline" 
                onClick={() => setAnalysisResult(null)}
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                Analisis Baru
              </Button>
            </div>

            {/* Risk Score Overview */}
            <Card className="bg-slate-800/50 border-slate-700 mb-6">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-white">
                  <TrendingUp className="h-5 w-5" />
                  <span>Skor Risiko Penipuan</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-6">
                  <div className="text-center">
                    <div className={`text-4xl font-bold ${getRiskColor(analysisResult.riskScore)}`}>
                      {analysisResult.riskScore}/100
                    </div>
                    <Badge 
                      variant={analysisResult.status === 'danger' ? 'destructive' : 
                              analysisResult.status === 'warning' ? 'secondary' : 'outline'}
                      className="mt-2"
                    >
                      {analysisResult.status === 'danger' ? 'TINGGI' : 
                       analysisResult.status === 'warning' ? 'SEDANG' : 'RENDAH'}
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <Progress 
                      value={analysisResult.riskScore} 
                      className="h-3 mb-2"
                    />
                    <p className="text-slate-300">
                      {analysisResult.status === 'danger' ? 
                        'Dokumen menunjukkan tanda-tanda penipuan yang kuat' :
                        analysisResult.status === 'warning' ? 
                        'Dokumen memerlukan verifikasi tambahan' :
                        'Dokumen tampak legitimate'
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Detailed Analysis */}
            <Tabs defaultValue="overview" className="space-y-4">
              <TabsList className="bg-slate-800 border-slate-700">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="extracted">Teks Terekstrak</TabsTrigger>
                <TabsTrigger value="entities">Entitas</TabsTrigger>
                <TabsTrigger value="indicators">Indikator Risiko</TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-white">
                      <AlertTriangle className="h-5 w-5" />
                      <span>Penjelasan AI</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-300 leading-relaxed">
                      {analysisResult.aiExplanation}
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="extracted">
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-white">
                      <FileText className="h-5 w-5" />
                      <span>Teks yang Diekstrak (OCR)</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-slate-300 whitespace-pre-wrap bg-slate-900/50 p-4 rounded-lg text-sm">
                      {analysisResult.extractedText}
                    </pre>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="entities">
                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Organisasi</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {analysisResult.entities.organizations.map((org, index) => (
                        <Badge key={index} variant="outline" className="mr-2 mb-2">
                          {org}
                        </Badge>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Domain</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {analysisResult.entities.domains.map((domain, index) => (
                        <Badge key={index} variant="secondary" className="mr-2 mb-2">
                          {domain}
                        </Badge>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">SWIFT Codes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {analysisResult.entities.swiftCodes.map((code, index) => (
                        <Badge key={index} variant="outline" className="mr-2 mb-2">
                          {code}
                        </Badge>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Jumlah</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {analysisResult.entities.amounts.map((amount, index) => (
                        <Badge key={index} variant="destructive" className="mr-2 mb-2">
                          {amount}
                        </Badge>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="indicators">
                <div className="space-y-4">
                  {analysisResult.riskIndicators.map((indicator, index) => (
                    <Card key={index} className="bg-slate-800/50 border-slate-700">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-white">{indicator.category}</h3>
                          <Badge variant={getRiskBadgeVariant(indicator.severity)}>
                            {indicator.severity.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-slate-300">{indicator.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>

      <PricingModal open={pricingModalOpen} onOpenChange={setPricingModalOpen} />
    </div>
  );
};

export default Index;
