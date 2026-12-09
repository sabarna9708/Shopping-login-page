
from pydantic import BaseModel, EmailStr, Field
from decimal import Decimal
from typing import Optional


# Login schema
class LoginSchema(BaseModel):
    email: EmailStr
    password: str


# Customer registration schema
class RegisterSchema(BaseModel):
    full_name: str
    email: EmailStr
    password: str


# User response schema
class UserResponse(BaseModel):
    user_id: int
    full_name: str
    email: EmailStr
    role: str


# Product creation schema
class ProductCreate(BaseModel):
    product_name: str
    description: Optional[str] = None
    category: Optional[str] = None
    price: Decimal = Field(gt=0)
    stock: int = Field(ge=0)
    image_url: Optional[str] = None


# Product update schema
class ProductUpdate(BaseModel):
    product_name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    price: Optional[Decimal] = Field(default=None, gt=0)
    stock: Optional[int] = Field(default=None, ge=0)
    image_url: Optional[str] = None


# Product response schema
class ProductResponse(BaseModel):
    product_id: int
    product_name: str
    description: Optional[str]
    category: Optional[str]
    price: Decimal
    stock: int
    image_url: Optional[str]

    class Config:
        from_attributes = True
