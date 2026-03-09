import { NextRequest } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { productDescription } = await request.json();

    if (!productDescription) {
      return new Response(
        JSON.stringify({ error: "请提供产品描述" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    const systemPrompt = `你是一位专业的小红书文案创作专家。你需要根据用户提供的产品描述，创作吸引人的小红书文案。

文案要求：
1. 标题要吸引眼球，使用表情符号和数字增加吸引力
2. 内容要有场景感和代入感
3. 使用口语化、年轻化的表达方式
4. 合理使用表情符号，增加阅读乐趣
5. 结尾要有互动引导
6. 添加合适的话题标签（#标签）
7. 字数控制在200-400字

输出格式：
【标题】
标题内容

【正文】
正文内容

【话题】
#话题标签`;

    const messages = [
      { role: "system" as const, content: systemPrompt },
      { role: "user" as const, content: `请为以下产品创作小红书文案：\n\n${productDescription}` }
    ];

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const llmStream = client.stream(messages, {
            temperature: 0.9,
            model: "doubao-seed-1-8-251228"
          });

          for await (const chunk of llmStream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              controller.enqueue(encoder.encode(text));
            }
          }

          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          controller.enqueue(encoder.encode(`\n\n[生成失败，请重试]`));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "Transfer-Encoding": "chunked"
      }
    });
  } catch (error) {
    console.error("API error:", error);
    return new Response(
      JSON.stringify({ error: "文案生成失败，请稍后重试" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
