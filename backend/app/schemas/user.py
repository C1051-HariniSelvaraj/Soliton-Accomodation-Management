from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr


class CurrentUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    full_name: str
    employee_id: str | None
    role: str
    gender: str | None
