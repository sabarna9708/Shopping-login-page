
from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status
)

from fastapi.middleware.cors import CORSMiddleware

from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from sqlalchemy.orm import Session

from database import engine, Base, get_db

import models
import schemas
import auth


# Create database tables if they do not already exist
Base.metadata.create_all(bind=engine)


# Create FastAPI application
app = FastAPI(
    title="Shopping Management System API",
    description="API for Admin and Customer Shopping Management",
    version="1.0"
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# JWT authentication scheme
security = HTTPBearer(auto_error=False)


# Home API
@app.get("/")
def home():
    return {
        "message": "Shopping Management Backend is running"
    }


# Customer registration API
@app.post("/register")
def register(
    user: schemas.RegisterSchema,
    db: Session = Depends(get_db)
):

    existing_user = db.query(models.User).filter(
        models.User.email == user.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_user = models.User(
        full_name=user.full_name,
        email=user.email,
        password=auth.hash_password(user.password),
        role="customer"
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "Customer registered successfully",
        "user_id": new_user.user_id
    }


# Login API
@app.post("/login")
def login(
    user: schemas.LoginSchema,
    db: Session = Depends(get_db)
):

    db_user = db.query(models.User).filter(
        models.User.email == user.email
    ).first()

    if not db_user:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not auth.verify_password(
        user.password,
        db_user.password
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = auth.create_access_token(
        {
            "sub": str(db_user.user_id),
            "role": db_user.role
        }
    )

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "user_id": db_user.user_id,
        "full_name": db_user.full_name,
        "email": db_user.email,
        "role": db_user.role
    }


# Get current logged-in user
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication token required"
        )

    payload = auth.verify_token(credentials.credentials)

    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid token information"
        )

    current_user = db.query(models.User).filter(
        models.User.user_id == user_id
    ).first()

    if not current_user:
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )

    return current_user


# Admin permission verification
def get_admin_user(
    current_user: models.User = Depends(get_current_user)
):

    if current_user.role != "admin":

        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return current_user


# Get logged-in user details
@app.get("/me", response_model=schemas.UserResponse)
def get_me(
    current_user: models.User = Depends(get_current_user)
):

    return current_user


# READ - View all products
@app.get("/products", response_model=list[schemas.ProductResponse])
def get_products(
    db: Session = Depends(get_db)
):

    products = db.query(models.Product).order_by(
        models.Product.product_id
    ).all()

    return products


# READ - View one product
@app.get("/products/{product_id}", response_model=schemas.ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):

    product = db.query(models.Product).filter(
        models.Product.product_id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    return product


# CREATE - Add product (Admin only)
@app.post(
    "/products",
    response_model=schemas.ProductResponse,
    status_code=201
)
def add_product(
    product: schemas.ProductCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_admin_user)
):

    new_product = models.Product(
        **product.model_dump()
    )

    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    return new_product


# UPDATE - Update product (Admin only)
@app.put(
    "/products/{product_id}",
    response_model=schemas.ProductResponse
)
def update_product(
    product_id: int,
    product: schemas.ProductUpdate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_admin_user)
):

    db_product = db.query(models.Product).filter(
        models.Product.product_id == product_id
    ).first()

    if not db_product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    update_data = product.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update information provided"
        )

    for key, value in update_data.items():
        setattr(db_product, key, value)

    db.commit()
    db.refresh(db_product)

    return db_product


# DELETE - Delete product (Admin only)
@app.delete("/products/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_admin_user)
):

    db_product = db.query(models.Product).filter(
        models.Product.product_id == product_id
    ).first()

    if not db_product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    db.delete(db_product)
    db.commit()

    return {
        "message": "Product deleted successfully"
    }


# View all registered users (Admin only)
@app.get("/users", response_model=list[schemas.UserResponse])
def get_users(
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_admin_user)
):

    users = db.query(models.User).order_by(
        models.User.user_id
    ).all()

    return users
