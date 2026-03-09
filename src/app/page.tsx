"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Loader2, 
  Copy, 
  Download, 
  RefreshCw, 
  ImageIcon, 
  Sparkles, 
  ExternalLink,
  Check,
  Share2,
  Package
} from "lucide-react";

export default function Home() {
  const [productDescription, setProductDescription] = useState("");
  const [imageStyle, setImageStyle] = useState("professional");
  const [isGeneratingCopy, setIsGeneratingCopy] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedCopy, setGeneratedCopy] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 生成文案（流式输出）
  const handleGenerateCopy = async () => {
    if (!productDescription.trim()) {
      alert("请输入产品描述");
      return;
    }

    setIsGeneratingCopy(true);
    setGeneratedCopy("");
    
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch("/api/generate-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productDescription }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error("文案生成失败");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("无法读取响应流");
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        setGeneratedCopy(prev => prev + chunk);
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        console.log("请求被取消");
      } else {
        console.error("文案生成错误:", error);
        alert("文案生成失败，请重试");
      }
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  // 生成产品图
  const handleGenerateImage = async () => {
    if (!productDescription.trim()) {
      alert("请输入产品描述");
      return;
    }

    setIsGeneratingImage(true);
    setImageUrls([]);

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          productDescription,
          style: imageStyle 
        })
      });

      const data = await response.json();

      if (data.success && data.imageUrls) {
        setImageUrls(data.imageUrls);
      } else {
        throw new Error(data.error || "图片生成失败");
      }
    } catch (error) {
      console.error("图片生成错误:", error);
      alert("图片生成失败，请重试");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // 一键生成（文案 + 图片）
  const handleGenerateAll = async () => {
    await Promise.all([handleGenerateCopy(), handleGenerateImage()]);
  };

  // 复制文案（带反馈）
  const handleCopyCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedCopy);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error("复制失败:", error);
      alert("复制失败，请手动选择复制");
    }
  };

  // 下载单张图片
  const handleDownloadImage = async (url: string, index: number) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `xiaohongshu-product-${index + 1}.png`;
      link.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("下载失败:", error);
      window.open(url, "_blank");
    }
  };

  // 下载所有图片
  const handleDownloadAllImages = async () => {
    if (imageUrls.length === 0) return;
    
    setIsDownloadingAll(true);
    
    try {
      for (let i = 0; i < imageUrls.length; i++) {
        await handleDownloadImage(imageUrls[i], i);
        // 添加延迟避免浏览器阻止多次下载
        if (i < imageUrls.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
    } finally {
      setIsDownloadingAll(false);
    }
  };

  // 打开小红书
  const openXiaohongshu = () => {
    window.open("https://www.xiaohongshu.com/", "_blank");
  };

  // 是否有内容
  const hasContent = generatedCopy || imageUrls.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-orange-50 to-amber-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-gray-900/80 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-rose-500" />
              <h1 className="text-xl font-bold bg-gradient-to-r from-rose-500 to-orange-500 bg-clip-text text-transparent">
                小红书文案 · 产品图生成器
              </h1>
            </div>
            <Button
              onClick={openXiaohongshu}
              variant="outline"
              className="gap-2 border-rose-300 text-rose-600 hover:bg-rose-50"
            >
              <ExternalLink className="h-4 w-4" />
              打开小红书
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* 发布引导卡片 - 有内容时显示 */}
        {hasContent && (
          <Card className="mb-6 shadow-lg border-0 bg-gradient-to-r from-rose-500 to-orange-500 text-white">
            <CardContent className="py-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <Share2 className="h-5 w-5" />
                  <div>
                    <p className="font-medium">内容已准备好，3步发布到小红书</p>
                    <p className="text-sm text-white/80">1. 复制文案 → 2. 下载图片 → 3. 打开小红书发布</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleCopyCopy}
                    variant="secondary"
                    size="sm"
                    className="gap-1"
                  >
                    {copySuccess ? (
                      <>
                        <Check className="h-4 w-4" />
                        已复制
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        复制文案
                      </>
                    )}
                  </Button>
                  {imageUrls.length > 0 && (
                    <Button
                      onClick={handleDownloadAllImages}
                      variant="secondary"
                      size="sm"
                      className="gap-1"
                      disabled={isDownloadingAll}
                    >
                      <Download className="h-4 w-4" />
                      {isDownloadingAll ? "下载中..." : "下载图片"}
                    </Button>
                  )}
                  <Button
                    onClick={openXiaohongshu}
                    size="sm"
                    className="bg-white text-rose-600 hover:bg-white/90 gap-1"
                  >
                    <ExternalLink className="h-4 w-4" />
                    发布
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左侧：输入区域 */}
          <div className="space-y-6">
            <Card className="shadow-lg border-0 bg-white/90 dark:bg-gray-800/90">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-2xl">📝</span>
                  产品描述
                </CardTitle>
                <CardDescription>
                  详细描述你的产品特点、卖点、使用场景等
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="例如：一款便携式榨汁机，USB充电，300ml容量，适合办公室、健身房使用，30秒快速出汁..."
                  value={productDescription}
                  onChange={(e) => setProductDescription(e.target.value)}
                  rows={6}
                  className="resize-none border-2 focus:border-rose-300"
                />

                <div className="space-y-2">
                  <Label>产品图风格</Label>
                  <Select value={imageStyle} onValueChange={setImageStyle}>
                    <SelectTrigger className="border-2 w-full">
                      <SelectValue placeholder="选择风格" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="minimalist">极简风格 - 白色背景，简洁构图</SelectItem>
                      <SelectItem value="lifestyle">生活场景 - 温馨家居，自然光线</SelectItem>
                      <SelectItem value="professional">专业商业 - 纯色背景，高清细节</SelectItem>
                      <SelectItem value="creative">创意艺术 - 独特构图，视觉冲击</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleGenerateAll}
                    disabled={isGeneratingCopy || isGeneratingImage}
                    className="flex-1 bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white shadow-lg"
                    size="lg"
                  >
                    {(isGeneratingCopy || isGeneratingImage) ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        生成中...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        一键生成
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleGenerateCopy}
                    disabled={isGeneratingCopy}
                    variant="outline"
                    size="lg"
                    className="border-2"
                  >
                    {isGeneratingCopy ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    仅文案
                  </Button>
                  <Button
                    onClick={handleGenerateImage}
                    disabled={isGeneratingImage}
                    variant="outline"
                    size="lg"
                    className="border-2"
                  >
                    {isGeneratingImage ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ImageIcon className="mr-2 h-4 w-4" />
                    )}
                    仅图片
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 使用技巧 */}
            <Card className="shadow-lg border-0 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800/50 dark:to-gray-700/50">
              <CardContent className="py-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">💡</span>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p className="font-medium text-foreground">使用技巧</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>产品描述越详细，生成的内容越精准</li>
                      <li>包含产品特点、适用场景、目标人群等</li>
                      <li>文案实时流式生成，可随时查看</li>
                      <li>生成后可一键复制文案、下载图片</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 右侧：结果展示 */}
          <div className="space-y-6">
            {/* 文案展示 */}
            <Card className="shadow-lg border-0 bg-white/90 dark:bg-gray-800/90">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <span className="text-2xl">✍️</span>
                    小红书文案
                  </CardTitle>
                  {generatedCopy && (
                    <div className="flex gap-2">
                      <Button
                        onClick={handleCopyCopy}
                        variant={copySuccess ? "default" : "ghost"}
                        size="sm"
                        className={copySuccess ? "bg-green-500 hover:bg-green-600 text-white" : ""}
                      >
                        {copySuccess ? (
                          <>
                            <Check className="h-4 w-4 mr-1" />
                            已复制
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4 mr-1" />
                            复制
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={handleGenerateCopy}
                        variant="ghost"
                        size="sm"
                        disabled={isGeneratingCopy}
                      >
                        <RefreshCw className={`h-4 w-4 mr-1 ${isGeneratingCopy ? 'animate-spin' : ''}`} />
                        重新生成
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {generatedCopy ? (
                  <div className="bg-gradient-to-br from-rose-50 to-orange-50 dark:from-gray-700 dark:to-gray-600 rounded-lg p-4 min-h-[200px] whitespace-pre-wrap font-sans text-sm leading-relaxed">
                    {generatedCopy}
                    {isGeneratingCopy && (
                      <span className="inline-block w-2 h-4 bg-rose-500 animate-pulse ml-1" />
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[200px] text-muted-foreground border-2 border-dashed rounded-lg">
                    <div className="text-center">
                      <Sparkles className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>输入产品描述后，点击生成按钮</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 产品图展示 */}
            <Card className="shadow-lg border-0 bg-white/90 dark:bg-gray-800/90">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <span className="text-2xl">🖼️</span>
                    产品图片
                  </CardTitle>
                  {imageUrls.length > 0 && (
                    <Button
                      onClick={handleDownloadAllImages}
                      variant="ghost"
                      size="sm"
                      disabled={isDownloadingAll}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      {isDownloadingAll ? "下载中..." : "下载全部"}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {imageUrls.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4">
                    {imageUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`产品图 ${index + 1}`}
                          className="w-full h-48 object-cover rounded-lg shadow-md transition-transform group-hover:scale-[1.02]"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                          <Button
                            onClick={() => handleDownloadImage(url, index)}
                            variant="secondary"
                            size="sm"
                          >
                            <Download className="h-4 w-4 mr-1" />
                            下载
                          </Button>
                        </div>
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                          图片 {index + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[200px] text-muted-foreground border-2 border-dashed rounded-lg">
                    <div className="text-center">
                      <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>{isGeneratingImage ? "AI 正在绘制中..." : "产品图将在这里展示"}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* 发布步骤卡片 */}
        <Card className="mt-8 shadow-lg border-0 bg-white/90 dark:bg-gray-800/90">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-rose-500" />
              发布到小红书
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-br from-rose-50 to-orange-50 dark:from-gray-700 dark:to-gray-600">
                <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold">1</div>
                <div>
                  <p className="font-medium">复制文案</p>
                  <p className="text-sm text-muted-foreground">点击「复制文案」按钮，文案自动复制到剪贴板</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-br from-rose-50 to-orange-50 dark:from-gray-700 dark:to-gray-600">
                <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center font-bold">2</div>
                <div>
                  <p className="font-medium">下载图片</p>
                  <p className="text-sm text-muted-foreground">点击「下载」保存图片到手机相册</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-br from-rose-50 to-orange-50 dark:from-gray-700 dark:to-gray-600">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold">3</div>
                <div>
                  <p className="font-medium">打开小红书发布</p>
                  <p className="text-sm text-muted-foreground">粘贴文案、上传图片，一键发布笔记</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/50 dark:bg-gray-900/50 mt-8">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-muted-foreground">
          <p>提示：本工具生成的内容仅供参考，发布前请检查内容是否符合平台规范</p>
        </div>
      </footer>
    </div>
  );
}
