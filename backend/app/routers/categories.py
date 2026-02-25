from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date
from app.database import get_db
from app.models import AssetCategory
from app.schemas import AssetCategoryCreate, AssetCategoryUpdate, AssetCategoryOut

router = APIRouter(prefix="/api/categories", tags=["asset_categories"])


@router.get("", response_model=list[AssetCategoryOut])
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(AssetCategory).order_by(AssetCategory.id).all()
    return [AssetCategoryOut.from_orm_obj(c) for c in cats]


@router.get("/{cat_id}", response_model=AssetCategoryOut)
def get_category(cat_id: int, db: Session = Depends(get_db)):
    cat = db.get(AssetCategory, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Asset category not found")
    return AssetCategoryOut.from_orm_obj(cat)


@router.post("", response_model=AssetCategoryOut, status_code=201)
def create_category(data: AssetCategoryCreate, db: Session = Depends(get_db)):
    existing = db.query(AssetCategory).filter(AssetCategory.name == data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category name already exists")
    cat = AssetCategory(
        name=data.name,
        created_date=data.created_date or date.today(),
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return AssetCategoryOut.from_orm_obj(cat)


@router.put("/{cat_id}", response_model=AssetCategoryOut)
def update_category(cat_id: int, data: AssetCategoryUpdate, db: Session = Depends(get_db)):
    cat = db.get(AssetCategory, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Asset category not found")
    if data.name is not None:
        dup = db.query(AssetCategory).filter(AssetCategory.name == data.name, AssetCategory.id != cat_id).first()
        if dup:
            raise HTTPException(status_code=400, detail="Category name already exists")
        cat.name = data.name
    db.commit()
    db.refresh(cat)
    return AssetCategoryOut.from_orm_obj(cat)


@router.delete("/{cat_id}", status_code=204)
def delete_category(cat_id: int, db: Session = Depends(get_db)):
    cat = db.get(AssetCategory, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Asset category not found")
    db.delete(cat)
    db.commit()
