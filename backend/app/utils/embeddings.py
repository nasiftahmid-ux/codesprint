"""OpenAI embedding helper."""
from openai import AsyncOpenAI
from app.config import get_settings

settings = get_settings()
_client: AsyncOpenAI | None = None


def _get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    return _client


async def get_embedding(text: str) -> list[float]:
    """Generate embedding for a single text string."""
    client = _get_client()
    text = text.replace("\n", " ").strip()
    if not text:
        return [0.0] * settings.EMBEDDING_DIM
    response = await client.embeddings.create(
        input=text,
        model=settings.EMBEDDING_MODEL,
    )
    return response.data[0].embedding


async def get_embeddings_batch(texts: list[str]) -> list[list[float]]:
    """Generate embeddings for multiple texts in a single API call."""
    client = _get_client()
    cleaned = [t.replace("\n", " ").strip() for t in texts]
    response = await client.embeddings.create(
        input=cleaned,
        model=settings.EMBEDDING_MODEL,
    )
    return [d.embedding for d in response.data]
