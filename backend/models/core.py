"""Pydantic models — each mirrored by a hand-written TS interface in frontend/src/lib/types.ts."""

import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field

ChallengeType = Literal["run", "cleanup", "steps"]
ChallengeStatus = Literal["open", "proposed", "rejected", "archived"]
PostKind = Literal["thought", "progress", "idea", "milestone", "photo"]


def _id() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Persona(BaseModel):
    game_name: str
    avatar: str


class Attributes(BaseModel):
    stamina: int = 0  # Ausdauer — km run
    care: int = 0  # Fürsorge — clean-ups
    persistence: int = 0  # Beständigkeit — steps
    community: int = 0  # Gemeinschaft — posts + kudos received


class Character(BaseModel):
    level: int = 1
    xp: int = 0
    level_floor: int = 0
    next_level: Optional[int] = None  # XP needed for the next level, None at max
    attributes: Attributes = Attributes()
    badges: list[str] = []
    districts: list[str] = []


class Me(BaseModel):
    user_id: str
    role: str
    game_name: str
    avatar: str
    lang: str = "de"
    joined_count: int = 0
    completed_count: int = 0
    character: Character = Character()
    champion: Optional[str] = None  # district whose crest this member wears this month


class MeUpdate(BaseModel):
    lang: Optional[Literal["de", "en"]] = None


class Challenge(BaseModel):
    id: str = Field(default_factory=_id)
    type: ChallengeType
    title_de: str
    title_en: str
    description_de: str = ""
    description_en: str = ""
    location: str = "Berlin"
    start_date: str  # YYYY-MM-DD
    end_date: str
    goal: float = 1
    unit: Literal["km", "steps", "rsvp"] = "rsvp"
    status: ChallengeStatus = "open"
    official: bool = True
    proposed_by: Optional[str] = None  # persona game name
    voucher_partner: Optional[str] = None
    medal_gated: bool = True
    cover_image: Optional[str] = None
    district: Optional[str] = None  # one of the 12 Berlin Bezirke
    lat: Optional[float] = None
    lng: Optional[float] = None
    participant_count: int = 0
    created_at: datetime = Field(default_factory=_now)


class ChallengeIn(BaseModel):
    type: ChallengeType
    title_de: str = Field(min_length=2)
    title_en: str = Field(min_length=2)
    description_de: str = ""
    description_en: str = ""
    location: str = "Berlin"
    start_date: str
    end_date: str
    goal: float = Field(default=1, gt=0)
    voucher_partner: Optional[str] = None
    cover_image: Optional[str] = None
    district: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    status: ChallengeStatus = "open"


class ProposalIn(BaseModel):
    type: ChallengeType
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=1000)
    location: str = "Berlin"
    start_date: str
    end_date: str
    goal: float = Field(default=1, gt=0)
    district: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None


class Participation(BaseModel):
    id: str = Field(default_factory=_id)
    challenge_id: str
    user_id: str
    progress: float = 0
    completed: bool = False
    joined_at: datetime = Field(default_factory=_now)
    completed_at: Optional[datetime] = None
    certificate_id: Optional[str] = None
    imported_steps: float = 0  # steps credited from health-export imports


class Participant(BaseModel):
    game_name: str
    avatar: str
    progress: float
    completed: bool
    level: int = 1
    champion: bool = False


class ChallengeDetail(BaseModel):
    challenge: Challenge
    participants: list[Participant]
    me: Optional[Participation] = None


class ProgressIn(BaseModel):
    amount: float = Field(gt=0, le=200000)


class Certificate(BaseModel):
    id: str = Field(default_factory=_id)
    serial: str
    user_id: str
    game_name: str
    avatar: str
    challenge_id: str
    challenge_title_de: str
    challenge_title_en: str
    challenge_type: ChallengeType
    goal: float
    unit: str
    location: str
    issued_at: datetime = Field(default_factory=_now)


class Voucher(BaseModel):
    id: str = Field(default_factory=_id)
    code: str
    partner: str
    discount_label: str = ""
    batch: str = ""
    assigned_to: Optional[str] = None
    assigned_at: Optional[datetime] = None
    challenge_id: Optional[str] = None
    redeemed: bool = False
    created_at: datetime = Field(default_factory=_now)


class CompletionResult(BaseModel):
    participation: Participation
    certificate: Optional[Certificate] = None
    voucher: Optional[Voucher] = None
    level_up: Optional[int] = None  # the new level, when this completion raised it


class DistrictImpact(BaseModel):
    name: str
    completions: int = 0
    cleanups: int = 0
    km: float = 0
    steps: int = 0
    active_challenges: int = 0


class MapPin(BaseModel):
    id: str
    type: ChallengeType
    title_de: str
    title_en: str
    lat: float
    lng: float
    district: Optional[str] = None


class Impact(BaseModel):
    districts: list[DistrictImpact]
    pins: list[MapPin]


class ActivityItem(BaseModel):
    kind: Literal["completed", "joined"]
    game_name: str
    avatar: str
    level: int = 1
    champion: bool = False
    challenge_id: str
    challenge_title_de: str
    challenge_title_en: str
    challenge_type: ChallengeType
    district: Optional[str] = None
    at: datetime


class CreditedChallenge(BaseModel):
    challenge_id: str
    title_de: str
    title_en: str
    added: int
    completed: bool


class StepImportResult(BaseModel):
    days: int
    total_steps: int
    first_day: Optional[str] = None
    last_day: Optional[str] = None
    credited: list[CreditedChallenge] = []
    level_up: Optional[int] = None


class RivalryRow(BaseModel):
    district: str
    points: int = 0
    cleanups: int = 0
    runs: int = 0
    steps: int = 0
    members: int = 0


class Champion(BaseModel):
    month: str  # YYYY-MM
    district: str
    points: int
    cleanups: int
    lat: float
    lng: float


class Rivalry(BaseModel):
    month: str
    month_end: str
    days_left: int
    standings: list[RivalryRow]
    reigning: Optional[Champion] = None
    champions: list[Champion] = []


class VoucherMintIn(BaseModel):
    partner: str = Field(min_length=2)
    discount_label: str = ""
    codes: list[str] = []  # explicit batch from the partner
    prefix: str = ""  # or generate `count` codes with this prefix
    count: int = Field(default=0, ge=0, le=500)


class Promo(BaseModel):
    id: str = Field(default_factory=_id)
    code: str
    partner: str
    description: str = ""
    shared_by: str = ""  # persona name
    avatar: str = ""
    user_id: str = ""
    hidden: bool = False
    created_at: datetime = Field(default_factory=_now)


class PromoIn(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    partner: str = Field(min_length=2, max_length=60)
    description: str = Field(default="", max_length=280)


class Comment(BaseModel):
    id: str = Field(default_factory=_id)
    user_id: str
    game_name: str
    avatar: str
    text: str
    created_at: datetime = Field(default_factory=_now)


class CommentIn(BaseModel):
    text: str = Field(min_length=1, max_length=500)


class Post(BaseModel):
    id: str
    kind: PostKind
    text: str
    game_name: str
    avatar: str
    image_url: Optional[str] = None
    challenge_id: Optional[str] = None
    challenge_title: Optional[str] = None
    certificate_id: Optional[str] = None
    kudos_count: int = 0
    kudoed: bool = False
    mine: bool = False
    flag_count: int = 0
    hidden: bool = False
    comments: list[Comment] = []
    champion: bool = False
    created_at: datetime


class Stats(BaseModel):
    members: int
    km: float
    steps: int
    cleanups: int
    certificates: int
    open_challenges: int


class UserRow(BaseModel):
    user_id: str
    role: str
    game_name: str = ""
    avatar: str = ""
    created_at: Optional[datetime] = None


class UsersPage(BaseModel):
    roles: list[str]
    users: list[UserRow]


class RoleIn(BaseModel):
    role: str


class AdminOverview(BaseModel):
    pending_proposals: int
    vouchers_available: int
    vouchers_assigned: int
    flagged_posts: int
    members: int
