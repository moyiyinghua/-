import { NextRequest, NextResponse } from "next/server";
import { ImageGenerationClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { productDescription, style } = await request.json();

    if (!productDescription) {
      return NextResponse.json(
        { error: "请提供产品描述" },
        { status: 400 }
      );
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new ImageGenerationClient(config, customHeaders);

    // 构建产品图生成的提示词
    const stylePrompts: Record<string, string> = {
      minimalist: "极简风格，白色背景，柔和光线，简洁构图",
      lifestyle: "生活场景风格，温馨家居环境，自然光线，有生活气息",
      professional: "专业商业摄影风格，纯色背景，高清细节，产品展示",
      creative: "创意风格，独特构图，艺术感，视觉冲击力"
    };

    const styleText = stylePrompts[style || "professional"] || stylePrompts.professional;
    
    const prompt = `产品摄影，${productDescription}，${styleText}，高质量，高清，专业摄影，适合电商展示`;

    const response = await client.generate({
      prompt,
      size: "2K",
      watermark: false
    });

    const helper = client.getResponseHelper(response);

    if (helper.success && helper.imageUrls.length > 0) {
      return NextResponse.json({
        success: true,
        imageUrls: helper.imageUrls
      });
    } else {
      return NextResponse.json(
        { 
          success: false, 
          error: helper.errorMessages.length > 0 
            ? helper.errorMessages.join("; ") 
            : "图片生成失败" 
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Image generation error:", error);
    return NextResponse.json(
      { success: false, error: "图片生成失败，请稍后重试" },
      { status: 500 }
    );
  }
}
