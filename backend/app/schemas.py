from pydantic import BaseModel, Field
from typing import Optional
from datetime import date
from app.models import AccountType


# ─── Account schemas ───
class AccountCreate(BaseModel):
    name: str = Field(..., max_length=100)
    type: AccountType
    created_date: Optional[date] = None


class AccountUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    type: Optional[AccountType] = None


class AccountOut(BaseModel):
    id: int
    name: str
    type: AccountType
    created_date: date
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_obj(cls, obj):
        return cls(
            id=obj.id,
            name=obj.name,
            type=obj.type,
            created_date=obj.created_date,
            created_at=obj.created_at.strftime("%Y-%m-%d %H:%M:%S") if obj.created_at else "",
            updated_at=obj.updated_at.strftime("%Y-%m-%d %H:%M:%S") if obj.updated_at else "",
        )


# ─── Asset Category schemas ───
class AssetCategoryCreate(BaseModel):
    name: str = Field(..., max_length=100)
    created_date: Optional[date] = None


class AssetCategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)


class AssetCategoryOut(BaseModel):
    id: int
    name: str
    created_date: date
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_obj(cls, obj):
        return cls(
            id=obj.id,
            name=obj.name,
            created_date=obj.created_date,
            created_at=obj.created_at.strftime("%Y-%m-%d %H:%M:%S") if obj.created_at else "",
            updated_at=obj.updated_at.strftime("%Y-%m-%d %H:%M:%S") if obj.updated_at else "",
        )


# ─── Ledger Entry schemas ───
class LedgerEntryCreate(BaseModel):
    update_date: str = Field(..., pattern=r"^\d{8}$")
    account_id: int
    asset_category_id: Optional[int] = None
    asset_code: Optional[str] = None
    asset_name: Optional[str] = None
    current_value: float
    currency: str = "CNY"


class LedgerEntryUpdate(BaseModel):
    update_date: Optional[str] = Field(None, pattern=r"^\d{8}$")
    account_id: Optional[int] = None
    asset_category_id: Optional[int] = None
    asset_code: Optional[str] = None
    asset_name: Optional[str] = None
    current_value: Optional[float] = None
    currency: Optional[str] = None


class LedgerEntryOut(BaseModel):
    id: int
    update_date: str
    account_id: int
    account_name: str
    account_type: AccountType
    asset_category_id: Optional[int]
    asset_category_name: Optional[str]
    asset_code: Optional[str]
    asset_name: Optional[str]
    current_value: float
    currency: str

    class Config:
        from_attributes = True


class LedgerBatchItem(BaseModel):
    asset_category_id: Optional[int] = None
    asset_code: Optional[str] = None
    asset_name: Optional[str] = None
    current_value: float
    currency: str = "CNY"


class LedgerBatchCreate(BaseModel):
    update_date: str = Field(..., pattern=r"^\d{8}$")
    account_id: int
    entries: list[LedgerBatchItem]
