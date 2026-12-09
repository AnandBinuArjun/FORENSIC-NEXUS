"""Typed Pydantic v2 request and response schemas matching contracts/openapi.json."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

RoleType = Literal["owner", "custodian", "examiner", "reviewer", "auditor"]
SourceType = Literal["disk_image", "memory_dump", "evtx", "pcap", "archive", "log_export", "binary", "other"]


class CaseCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    authority: str = Field(min_length=1, max_length=500)
    scope: str = Field(min_length=1, max_length=2000)
    retention_days: int = Field(default=365, ge=1, le=36500)


class CaseResponse(BaseModel):
    id: str
    tenant_id: str
    title: str
    authority: str
    scope: str
    retention_days: int
    status: str
    created_by: str
    created_at: datetime
    request_id: str


class MembershipCreateRequest(BaseModel):
    subject: str = Field(min_length=1, max_length=255)
    role: RoleType


class MembershipResponse(BaseModel):
    tenant_id: str
    case_id: str
    subject: str
    role: RoleType
    granted_by: str
    created_at: datetime


class EvidenceSourceSchema(BaseModel):
    source_type: SourceType
    source_identifier: str = Field(min_length=1, max_length=500)
    acquisition_tool: str = Field(min_length=1, max_length=120)
    acquisition_tool_version: str = Field(min_length=1, max_length=64)
    acquisition_authority: str = Field(min_length=1, max_length=500)
    original_clock_time: str | None = None
    clock_source: str | None = None
    clock_uncertainty_seconds: float | None = None


class EvidenceReserveRequest(BaseModel):
    source: EvidenceSourceSchema
    filename: str = Field(min_length=1, max_length=255)
    expected_sha256: str | None = Field(default=None, pattern=r"^[0-9a-f]{64}$")
    expected_size_bytes: int | None = Field(default=None, ge=0)
    retention_days: int | None = Field(default=None, ge=1, le=36500)
    legal_hold: bool = False


class EvidenceFinalizeRequest(BaseModel):
    upload_session_id: UUID
    object_version: str | None = None


class EvidenceResponse(BaseModel):
    id: str
    tenant_id: str
    case_id: str
    source: dict[str, Any]
    upload_session_id: str
    upload_url: str | None = None
    expected_sha256: str | None = None
    expected_size_bytes: int | None = None
    sha256: str | None = None
    size_bytes: int | None = None
    object_key: str | None = None
    object_version: str | None = None
    status: str
    legal_hold: bool
    retain_until: datetime | None = None
    current_custodian: str
    created_by: str
    created_at: datetime
    verified_at: datetime | None = None
    request_id: str


class EvidencePreviewResponse(BaseModel):
    evidence_id: str
    offset: int
    length: int
    total_size_bytes: int
    hex_dump: str
    safe_ascii: str
    request_id: str


class CustodyEventResponse(BaseModel):
    tenant_id: str
    case_id: str
    evidence_id: str
    seq: int
    schema_version: str
    payload: dict[str, Any]
    prev_hash: str
    event_hash: str
    signature_b64: str
    key_id: str
    created_at: datetime


class CustodyCheckpointResponse(BaseModel):
    id: str
    last_seq: int
    head_event_hash: str
    checkpoint_hash: str
    signature_b64: str
    key_id: str
    external_ref: str
    created_at: datetime


class CustodyChainResponse(BaseModel):
    evidence_id: str
    chain_valid: bool
    uncheckpointed_tail_count: int
    events: list[CustodyEventResponse]
    checkpoints: list[CustodyCheckpointResponse]
    public_keys: dict[str, str]
    request_id: str


class TransferOfferRequest(BaseModel):
    to_custodian: str = Field(min_length=1, max_length=255)
    reason: str = Field(min_length=1, max_length=1000)


class TransferAcceptRequest(BaseModel):
    decision: Literal["accept", "reject"]
    reason: str = Field(min_length=1, max_length=1000)


class TransferResponse(BaseModel):
    id: str
    evidence_id: str
    from_custodian: str
    to_custodian: str
    reason: str
    status: str
    offered_at: datetime
    resolved_at: datetime | None = None
    resolved_by: str | None = None
    request_id: str


class HoldRequest(BaseModel):
    reason: str = Field(min_length=1, max_length=1000)


class HoldResponse(BaseModel):
    id: str
    evidence_id: str
    status: str
    reason: str
    placed_by: str
    release_requested_by: str | None = None
    release_approved_by: str | None = None
    request_id: str


class DispositionActionRequest(BaseModel):
    action: Literal["request", "approve"]
    disposition_id: UUID | None = None
    reason: str = Field(min_length=1, max_length=1000)


class DispositionResponse(BaseModel):
    id: str
    evidence_id: str
    status: str
    reason: str
    requested_by: str
    approved_by: str | None = None
    storage_confirmation: str | None = None
    request_id: str


class AuditLogResponse(BaseModel):
    id: str
    actor: str
    action: str
    resource_type: str
    resource_id: str
    outcome: str
    metadata: dict[str, Any]
    created_at: datetime


class MethodRegisterResponse(BaseModel):
    method_id: str
    method_version: str
    tool_name: str
    tool_version: str
    supported_formats: list[str]
    limitations: str
    validation_status: str
    reviewer: str | None = None
    approved_at: datetime | None = None
