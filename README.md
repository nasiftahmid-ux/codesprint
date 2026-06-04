# CareerPilot 🚀

> **Your Agentic AI Career Co-Pilot** — Upload your CV, let AI hunt jobs, score your fit, draft applications, and track your career progress.

Built for **Codesprint Hackathon** by Poridhi.io.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        User Browser                             │
│                     (Next.js 15 Frontend)                       │
└──────────────────────────┬──────────────────────────────────────┘
                           │ REST + SSE
┌──────────────────────────▼──────────────────────────────────────┐
│                     FastAPI Backend                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │ CV Upload │ │Job Hunter│ │    AI    │ │    Tracker       │   │
│  │ Pipeline  │ │  Agent   │ │Assistant │ │  CRUD + Stats    │   │
│  └─────┬────┘ └────┬─────┘ └────┬─────┘ └───────┬──────────┘   │
│        │           │            │                │              │
│  ┌─────▼───────────▼────────────▼────────────────▼──────────┐   │
│  │              Service Layer (Business Logic)              │   │
│  └──────┬────────────┬────────────┬──────────────┬──────────┘   │
└─────────┼────────────┼────────────┼──────────────┼──────────────┘
          │            │            │              │
 ┌────────▼───┐  ┌─────▼─────┐ ┌───▼──────┐ ┌────▼──────────┐
 │  Qdrant    │  │  SerpAPI  │ │  Claude   │ │  Supabase     │
 │ (Vectors)  │  │(Job Search│ │  (LLM)   │ │(Auth + PgSQL) │
 └────────────┘  └───────────┘ └──────────┘ └───────────────┘
```

## Features — The Four Pillars

### Pillar 1: Job Hunter Agent 🔍
- Natural language job search ("Find me ML internships in Dhaka")
- Live web search via SerpAPI (Google Jobs)
- Programmatic fit scoring: `0.4×skills + 0.3×experience + 0.2×education + 0.1×projects`
- Structured job cards with score breakdown and reasoning

### Pillar 2: Profile & Resume Intelligence 📄
- PDF/DOCX upload with real-time processing animation
- LLM-powered section detection (education, experience, skills, projects)
- Semantic embedding + vector storage in Qdrant
- Parsed profile view with tabbed sections

### Pillar 3: Personal AI Assistant 🧠
- Conversational chat with full CV context (RAG-grounded)
- Readiness assessments, skill gap analysis, roadmap generation
- Cover letter drafting from actual experience
- Streaming responses with session memory

### Pillar 4: Productivity & Progress Tracker 📋
- Kanban board (Wishlist → Applied → Interviewing → Offer)
- Calendar with deadline/interview/goal events
- To-do list with priorities and completion tracking
- Progress dashboard with stats, pipeline chart, streak counter

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router, TypeScript) |
| Backend | FastAPI (Python 3.12) |
| Database | PostgreSQL (via Supabase) |
| Vector DB | Qdrant |
| Auth | Supabase Auth (Email + Google OAuth) |
| LLM | Claude (Anthropic) |
| Embeddings | text-embedding-3-small (OpenAI) |
| Job Search | SerpAPI (Google Jobs) |
| Deployment | Vercel (FE) + Railway (BE + Qdrant) |

## Setup

### Prerequisites
- Node.js 18+
- Python 3.11+
- Docker (for Qdrant)

### 1. Clone & Install

```bash
git clone https://github.com/your-repo/careerpilot.git
cd careerpilot

# Frontend
cd frontend && npm install && cd ..

# Backend
cd backend && pip install -r requirements.txt && cd ..
```

### 2. Environment Variables

Copy and fill in the `.env` files:

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your API keys
```

Create `frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Start Services

```bash
# Start Qdrant (Docker)
docker-compose up qdrant -d

# Start Backend
cd backend && uvicorn app.main:app --reload --port 8000

# Start Frontend (new terminal)
cd frontend && npm run dev
```

### 4. Open App
Visit `http://localhost:3000`

## Environment Variables

| Variable | Service | Required |
|----------|---------|----------|
| `SUPABASE_URL` | Backend | ✅ |
| `SUPABASE_SERVICE_KEY` | Backend | ✅ |
| `SUPABASE_JWT_SECRET` | Backend | ✅ |
| `QDRANT_URL` | Backend | ✅ |
| `OPENAI_API_KEY` | Backend | ✅ |
| `ANTHROPIC_API_KEY` | Backend | ✅ |
| `SERPAPI_KEY` | Backend | ✅ |
| `NEXT_PUBLIC_API_URL` | Frontend | ✅ |
| `NEXT_PUBLIC_SUPABASE_URL` | Frontend | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Frontend | ✅ |

## Demo Flow

1. **Sign In** → Google OAuth or demo login
2. **Upload CV** → Watch real-time processing (parse → chunk → embed)
3. **View Profile** → See parsed sections (education, skills, experience, projects)
4. **Search Jobs** → "Find me ML internships in Dhaka" → Get scored job cards
5. **View Fit Score** → Click job → See 4-axis breakdown with reasoning
6. **Ask AI** → "Am I ready for this role?" → Grounded response from CV
7. **Draft Cover Letter** → Personalized letter referencing real experience
8. **Track Applications** → Save to Kanban → Move through stages
9. **Check Progress** → View dashboard stats, streak, pipeline chart

## RAG Architecture

```
CV Upload → Text Extraction (PyMuPDF/python-docx)
         → Section Detection (Claude LLM)
         → Chunking (by section)
         → Embedding (text-embedding-3-small)
         → Vector Storage (Qdrant)

Query → Query Embedding
     → Vector Search (Qdrant, top-5, user-filtered)
     → Context Assembly + Chat History
     → LLM Generation (Claude, streaming)
     → Streamed Response (SSE)
```

## Fit Score Formula

```
score = 0.40 × skills_match
      + 0.30 × experience_match
      + 0.20 × education_match
      + 0.10 × project_match
```

Each dimension is scored 0.0–1.0 by the LLM analyzing the job description against CV context. The weighted average is enforced programmatically in the backend.

## Project Structure

```
careerpilot/
├── frontend/          # Next.js 15 (App Router)
│   └── src/
│       ├── app/       # Pages (landing, auth, dashboard, jobs, assistant, tracker, profile)
│       ├── lib/       # API client
│       └── types/     # TypeScript interfaces
├── backend/           # FastAPI
│   └── app/
│       ├── routers/   # API endpoints
│       ├── services/  # Business logic
│       ├── agents/    # Prompts + tools
│       └── utils/     # CV parser, embeddings
├── docker-compose.yml
└── README.md
```

## License

Built for Codesprint Hackathon. MIT License.
