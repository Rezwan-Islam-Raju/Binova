"""প্রোডাক্ট অ্যাট্রিবিউট (মডিউল ৫): colors, units, sizes, weights।"""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

AttributeType = Literal["colors", "units", "sizes", "weights"]
AttributeName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]


class AttributeWrite(BaseModel):
    name: AttributeName


class AttributeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    created_at: datetime
