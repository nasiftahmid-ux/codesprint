"""CV Service — upload, parse, chunk, embed, store pipeline."""
import json
import uuid
from datetime import datetime, timezone
from anthropic import AsyncAnthropic
from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct
from app.config import get_settings
from app.utils.cv_parser import extract_text
from app.utils.embeddings import get_embedding
from app.agents.prompts import CV_SECTION_DETECTION_PROMPT

settings = get_settings()


class CVService:
    def __init__(self, supabase, qdrant: QdrantClient):
        self.sb = supabase
        self.qdrant = qdrant
        self.llm = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)

    async def process_cv(self, user_id: str, filename: str, content: bytes, content_type: str):
        """Full pipeline: extract → parse sections → embed → store."""
        try:
            # 1. Extract raw text
            raw_text = extract_text(content, content_type)
            if not raw_text or len(raw_text) < 50:
                raise ValueError("Could not extract sufficient text from CV")

            # 2. Detect sections via LLM
            sections = await self._detect_sections(raw_text)

            # 3. Delete old sections & vectors for this user
            old_sections = self.sb.table("cv_sections").select("embedding_id").eq(
                "user_id", user_id
            ).execute().data
            old_ids = [s["embedding_id"] for s in old_sections if s.get("embedding_id")]
            if old_ids:
                self.qdrant.delete(
                    collection_name=settings.QDRANT_COLLECTION,
                    points_selector=old_ids,
                )
            self.sb.table("cv_sections").delete().eq("user_id", user_id).execute()

            # 4. Embed and store each section
            for section_type, section_content in sections.items():
                if not section_content or not section_content.strip():
                    continue

                embedding_id = str(uuid.uuid4())

                # Generate embedding
                embedding = await get_embedding(section_content)

                # Store in Qdrant
                self.qdrant.upsert(
                    collection_name=settings.QDRANT_COLLECTION,
                    points=[
                        PointStruct(
                            id=embedding_id,
                            vector=embedding,
                            payload={
                                "user_id": user_id,
                                "section_type": section_type,
                                "content": section_content,
                            },
                        )
                    ],
                )

                # Store in PostgreSQL
                self.sb.table("cv_sections").insert({
                    "user_id": user_id,
                    "section_type": section_type,
                    "content": section_content,
                    "embedding_id": embedding_id,
                    "metadata": {"char_count": len(section_content)},
                }).execute()

            # 5. Update user profile
            self.sb.table("profiles").update({
                "cv_filename": filename,
                "cv_uploaded_at": datetime.now(timezone.utc).isoformat(),
                "cv_raw_text": raw_text[:10000],  # Cap raw text storage
                "cv_parsed_json": sections,
                "onboarding_complete": True,
            }).eq("id", user_id).execute()

            # 6. Log activity
            self.sb.table("activity_log").insert({
                "user_id": user_id,
                "action": "cv_uploaded",
                "metadata": {"filename": filename, "sections": list(sections.keys())},
            }).execute()

        except Exception as e:
            print(f"CV processing error for user {user_id}: {e}")
            # Store error state
            self.sb.table("profiles").update({
                "cv_parsed_json": {"error": str(e)},
            }).eq("id", user_id).execute()
            raise

    async def _detect_sections(self, raw_text: str) -> dict:
        """Use LLM to parse CV text into structured sections."""
        prompt = CV_SECTION_DETECTION_PROMPT.format(cv_text=raw_text[:8000])

        response = await self.llm.messages.create(
            model=settings.LLM_MODEL,
            max_tokens=4000,
            messages=[{"role": "user", "content": prompt}],
        )

        text = response.content[0].text.strip()
        # Clean potential markdown wrapping
        if text.startswith("```"):
            text = text.split("\n", 1)[1]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()

        try:
            sections = json.loads(text)
        except json.JSONDecodeError:
            # Fallback: treat entire text as summary
            sections = {
                "summary": raw_text[:500],
                "education": "",
                "experience": "",
                "skills": "",
                "projects": "",
            }

        return sections

    async def get_profile(self, user_id: str) -> dict:
        """Get user's parsed CV profile."""
        profile = self.sb.table("profiles").select(
            "full_name, email, cv_filename, cv_uploaded_at, cv_parsed_json, onboarding_complete"
        ).eq("id", user_id).single().execute()

        sections = self.sb.table("cv_sections").select("*").eq(
            "user_id", user_id
        ).order("created_at").execute()

        return {
            "profile": profile.data,
            "sections": sections.data,
        }
