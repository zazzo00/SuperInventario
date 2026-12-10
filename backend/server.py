from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
SECRET_KEY = os.environ.get('JWT_SECRET')
if not SECRET_KEY or len(SECRET_KEY) < 32:
    raise RuntimeError(
        "JWT_SECRET mancante o troppo corta (min 32 caratteri). "
        "Generane una con: python3 -c \"import secrets; print(secrets.token_hex(32))\""
    )
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24 * 7  # 7 days

security = HTTPBearer()

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class InventoryCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    icon: Optional[str] = "Package"

class InventoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None

class InventoryResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    name: str
    description: str
    icon: str
    created_at: str
    updated_at: str
    total_items: int = 0
    total_value: float = 0.0

class CategoryCreate(BaseModel):
    name: str
    color: Optional[str] = "#4F46E5"

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None

class CategoryResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    inventory_id: str
    name: str
    color: str
    created_at: str
    item_count: int = 0

class ItemCreate(BaseModel):
    name: str
    category_id: str
    description: Optional[str] = ""
    quantity: int = 1
    price: Optional[float] = 0.0
    notes: Optional[str] = ""
    photo: Optional[str] = None  # Base64 encoded image

class ItemUpdate(BaseModel):
    name: Optional[str] = None
    category_id: Optional[str] = None
    description: Optional[str] = None
    quantity: Optional[int] = None
    price: Optional[float] = None
    notes: Optional[str] = None
    photo: Optional[str] = None

class ItemResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    inventory_id: str
    category_id: str
    category_name: Optional[str] = None
    name: str
    description: str
    quantity: int
    price: float
    notes: str
    photo: Optional[str] = None
    created_at: str
    updated_at: str

# ============== HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode = {"sub": user_id, "exp": expire}
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "created_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_access_token(user_id)
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            created_at=now
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user or not verify_password(user_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token(user["id"])
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        created_at=current_user["created_at"]
    )

# ============== INVENTORY ROUTES ==============

@api_router.post("/inventories", response_model=InventoryResponse)
async def create_inventory(data: InventoryCreate, current_user: dict = Depends(get_current_user)):
    inventory_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    inventory_doc = {
        "id": inventory_id,
        "user_id": current_user["id"],
        "name": data.name,
        "description": data.description or "",
        "icon": data.icon or "Package",
        "created_at": now,
        "updated_at": now
    }
    
    await db.inventories.insert_one(inventory_doc)
    
    return InventoryResponse(**inventory_doc, total_items=0, total_value=0.0)

@api_router.get("/inventories", response_model=List[InventoryResponse])
async def get_inventories(current_user: dict = Depends(get_current_user)):
    inventories = await db.inventories.find(
        {"user_id": current_user["id"]}, 
        {"_id": 0}
    ).to_list(100)
    
    result = []
    for inv in inventories:
        # Count items and calculate total value
        items = await db.items.find({"inventory_id": inv["id"]}, {"_id": 0}).to_list(1000)
        total_items = sum(item.get("quantity", 0) for item in items)
        total_value = sum(item.get("price", 0) * item.get("quantity", 1) for item in items)
        
        result.append(InventoryResponse(
            **inv,
            total_items=total_items,
            total_value=total_value
        ))
    
    return result

@api_router.get("/inventories/{inventory_id}", response_model=InventoryResponse)
async def get_inventory(inventory_id: str, current_user: dict = Depends(get_current_user)):
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    items = await db.items.find({"inventory_id": inventory_id}, {"_id": 0}).to_list(1000)
    total_items = sum(item.get("quantity", 0) for item in items)
    total_value = sum(item.get("price", 0) * item.get("quantity", 1) for item in items)
    
    return InventoryResponse(**inventory, total_items=total_items, total_value=total_value)

@api_router.put("/inventories/{inventory_id}", response_model=InventoryResponse)
async def update_inventory(inventory_id: str, data: InventoryUpdate, current_user: dict = Depends(get_current_user)):
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.inventories.update_one({"id": inventory_id}, {"$set": update_data})
    
    updated = await db.inventories.find_one({"id": inventory_id}, {"_id": 0})
    
    items = await db.items.find({"inventory_id": inventory_id}, {"_id": 0}).to_list(1000)
    total_items = sum(item.get("quantity", 0) for item in items)
    total_value = sum(item.get("price", 0) * item.get("quantity", 1) for item in items)
    
    return InventoryResponse(**updated, total_items=total_items, total_value=total_value)

@api_router.delete("/inventories/{inventory_id}")
async def delete_inventory(inventory_id: str, current_user: dict = Depends(get_current_user)):
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    # Delete all items and categories in this inventory
    await db.items.delete_many({"inventory_id": inventory_id})
    await db.categories.delete_many({"inventory_id": inventory_id})
    await db.inventories.delete_one({"id": inventory_id})
    
    return {"message": "Inventory deleted successfully"}

# ============== CATEGORY ROUTES ==============

@api_router.post("/inventories/{inventory_id}/categories", response_model=CategoryResponse)
async def create_category(inventory_id: str, data: CategoryCreate, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    category_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    category_doc = {
        "id": category_id,
        "inventory_id": inventory_id,
        "name": data.name,
        "color": data.color or "#4F46E5",
        "created_at": now
    }
    
    await db.categories.insert_one(category_doc)
    
    return CategoryResponse(**category_doc, item_count=0)

@api_router.get("/inventories/{inventory_id}/categories", response_model=List[CategoryResponse])
async def get_categories(inventory_id: str, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    categories = await db.categories.find(
        {"inventory_id": inventory_id},
        {"_id": 0}
    ).to_list(100)
    
    result = []
    for cat in categories:
        item_count = await db.items.count_documents({"category_id": cat["id"]})
        result.append(CategoryResponse(**cat, item_count=item_count))
    
    return result

@api_router.put("/inventories/{inventory_id}/categories/{category_id}", response_model=CategoryResponse)
async def update_category(inventory_id: str, category_id: str, data: CategoryUpdate, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    category = await db.categories.find_one({"id": category_id, "inventory_id": inventory_id})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    
    await db.categories.update_one({"id": category_id}, {"$set": update_data})
    
    updated = await db.categories.find_one({"id": category_id}, {"_id": 0})
    item_count = await db.items.count_documents({"category_id": category_id})
    
    return CategoryResponse(**updated, item_count=item_count)

@api_router.delete("/inventories/{inventory_id}/categories/{category_id}")
async def delete_category(inventory_id: str, category_id: str, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    category = await db.categories.find_one({"id": category_id, "inventory_id": inventory_id})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Delete all items in this category
    await db.items.delete_many({"category_id": category_id})
    await db.categories.delete_one({"id": category_id})
    
    return {"message": "Category deleted successfully"}

# ============== ITEM ROUTES ==============

@api_router.post("/inventories/{inventory_id}/items", response_model=ItemResponse)
async def create_item(inventory_id: str, data: ItemCreate, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    # Verify category exists
    category = await db.categories.find_one({"id": data.category_id, "inventory_id": inventory_id})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    item_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    item_doc = {
        "id": item_id,
        "inventory_id": inventory_id,
        "category_id": data.category_id,
        "name": data.name,
        "description": data.description or "",
        "quantity": data.quantity,
        "price": data.price or 0.0,
        "notes": data.notes or "",
        "photo": data.photo,
        "created_at": now,
        "updated_at": now
    }
    
    await db.items.insert_one(item_doc)
    
    return ItemResponse(**item_doc, category_name=category["name"])

@api_router.get("/inventories/{inventory_id}/items", response_model=List[ItemResponse])
async def get_items(
    inventory_id: str, 
    category_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    query = {"inventory_id": inventory_id}
    if category_id:
        query["category_id"] = category_id
    
    items = await db.items.find(query, {"_id": 0}).to_list(1000)
    
    # Get category names
    categories = await db.categories.find({"inventory_id": inventory_id}, {"_id": 0}).to_list(100)
    cat_map = {cat["id"]: cat["name"] for cat in categories}
    
    result = []
    for item in items:
        result.append(ItemResponse(**item, category_name=cat_map.get(item["category_id"], "Unknown")))
    
    return result

@api_router.get("/inventories/{inventory_id}/items/{item_id}", response_model=ItemResponse)
async def get_item(inventory_id: str, item_id: str, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    item = await db.items.find_one({"id": item_id, "inventory_id": inventory_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    category = await db.categories.find_one({"id": item["category_id"]}, {"_id": 0})
    category_name = category["name"] if category else "Unknown"
    
    return ItemResponse(**item, category_name=category_name)

@api_router.put("/inventories/{inventory_id}/items/{item_id}", response_model=ItemResponse)
async def update_item(inventory_id: str, item_id: str, data: ItemUpdate, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    item = await db.items.find_one({"id": item_id, "inventory_id": inventory_id})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # If changing category, verify new category exists
    if data.category_id:
        category = await db.categories.find_one({"id": data.category_id, "inventory_id": inventory_id})
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.items.update_one({"id": item_id}, {"$set": update_data})
    
    updated = await db.items.find_one({"id": item_id}, {"_id": 0})
    category = await db.categories.find_one({"id": updated["category_id"]}, {"_id": 0})
    category_name = category["name"] if category else "Unknown"
    
    return ItemResponse(**updated, category_name=category_name)

@api_router.delete("/inventories/{inventory_id}/items/{item_id}")
async def delete_item(inventory_id: str, item_id: str, current_user: dict = Depends(get_current_user)):
    # Verify inventory belongs to user
    inventory = await db.inventories.find_one(
        {"id": inventory_id, "user_id": current_user["id"]}
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    item = await db.items.find_one({"id": item_id, "inventory_id": inventory_id})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    await db.items.delete_one({"id": item_id})
    
    return {"message": "Item deleted successfully"}

# ============== STATS ROUTE ==============

@api_router.get("/stats")
async def get_stats(current_user: dict = Depends(get_current_user)):
    inventories = await db.inventories.find(
        {"user_id": current_user["id"]}, 
        {"_id": 0}
    ).to_list(100)
    
    inventory_ids = [inv["id"] for inv in inventories]
    
    total_items = 0
    total_value = 0.0
    
    for inv_id in inventory_ids:
        items = await db.items.find({"inventory_id": inv_id}, {"_id": 0}).to_list(1000)
        total_items += sum(item.get("quantity", 0) for item in items)
        total_value += sum(item.get("price", 0) * item.get("quantity", 1) for item in items)
    
    total_categories = await db.categories.count_documents({"inventory_id": {"$in": inventory_ids}})
    
    return {
        "total_inventories": len(inventories),
        "total_categories": total_categories,
        "total_items": total_items,
        "total_value": total_value
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
