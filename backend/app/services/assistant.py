"""AI Assistant Service — RAG-grounded chat with streaming."""
from typing import AsyncGenerator
from anthropic import AsyncAnthropic
from qdrant_client import QdrantClient
from app.config import get_settings
from app.agents.tools import retrieve_cv_context
from app.agents.prompts import ASSISTANT_SYSTEM_PROMPT

settings = get_settings()


class AssistantService:
    def __init__(self, supabase, qdrant: QdrantClient):
        self.sb = supabase
        self.qdrant = qdrant
        self.llm = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)

    async def chat_stream(
        self,
        user_id: str,
        message: str,
        history: list[dict],
        job_context: str | None = None,
    ) -> AsyncGenerator[str, None]:
        """Stream a RAG-grounded response."""

        # 1. Retrieve relevant CV context
        cv_chunks = await retrieve_cv_context(
            self.qdrant, user_id, message, top_k=5
        )
        cv_context = "\n---\n".join(cv_chunks) if cv_chunks else "No CV data uploaded yet."

        # Add job context if provided
        if job_context:
            cv_context += f"\n\n--- RELEVANT JOB DESCRIPTION ---\n{job_context[:2000]}"

        # 2. Build system prompt
        system_prompt = ASSISTANT_SYSTEM_PROMPT.format(cv_context=cv_context)

        # 3. Build messages array (with history for session memory)
        messages = []
        for msg in history[-10:]:  # Last 10 messages for context window management
            messages.append({
                "role": msg["role"],
                "content": msg["content"],
            })
        # Ensure the current message is included if not already in history
        if not messages or messages[-1]["content"] != message:
            messages.append({"role": "user", "content": message})

        # 4. Stream response from Claude
        async with self.llm.messages.stream(
            model=settings.LLM_MODEL,
            max_tokens=2000,
            system=system_prompt,
            messages=messages,
        ) as stream:
            async for text in stream.text_stream:
                yield text
