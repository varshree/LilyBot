from src.core.database.integrations.models import (
    WorkflowStatus,
    WorkflowResult,
    WorkflowContext
)

from simpleeval import simple_eval
from typing import Any

from jinja2.sandbox import ImmutableSandboxedEnvironment

jinja = ImmutableSandboxedEnvironment()

async def execute_workflow(
    workflow: dict[str, Any],
    context: WorkflowContext,
    max_steps: int = 100,
) -> WorkflowResult:

    nodes = workflow["nodes"]
    current = workflow["start"]

    for _ in range(max_steps):
        node = nodes[current]
        node_type = node["type"]

        if node_type == "condition":
            result = simple_eval(
                node["expr"],
                names=context.values
            )

            current = node["true"] if result else node["false"]

        elif node_type == "reject":
            message = jinja.from_string(
                node["content"]
            ).render(**context.values)

            return WorkflowResult(
                status=WorkflowStatus.REJECTED,
                message=message,
            )

        elif node_type == "continue":
            return WorkflowResult(
                status=WorkflowStatus.CONTINUE,
            )

        elif node_type == "end":
            return WorkflowResult(
                status=WorkflowStatus.COMPLETED,
            )

        else:
            raise ValueError(
                f"Unknown workflow node: {node_type}"
            )

    raise RuntimeError("Workflow execution limit exceeded.")