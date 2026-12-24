"""Validate captured synthetic HTTP request/response bodies against OpenAPI 3.1 schemas.
Requires Python jsonschema; not needed by the default dependency-free app.
"""
from pathlib import Path
import json
import sys
from jsonschema import Draft202012Validator

contract = json.loads(Path("docs/openapi.json").read_text())
samples = json.load(sys.stdin)
checked = 0
for sample in samples:
    operation = contract["paths"][sample["path"]][sample["method"].lower()]
    response_schema = operation["responses"][str(sample["status"])]["content"]["application/json"]["schema"]
    Draft202012Validator.check_schema(response_schema)
    Draft202012Validator(response_schema).validate(sample["response"])
    checked += 1
    if sample["status"] == 200 and "requestBody" in operation:
        request_schema = operation["requestBody"]["content"]["application/json"]["schema"]
        Draft202012Validator.check_schema(request_schema)
        Draft202012Validator(request_schema).validate(sample["request"])
        checked += 1
print(json.dumps({"openapi_contract_bodies_validated": checked, "samples": len(samples)}))
