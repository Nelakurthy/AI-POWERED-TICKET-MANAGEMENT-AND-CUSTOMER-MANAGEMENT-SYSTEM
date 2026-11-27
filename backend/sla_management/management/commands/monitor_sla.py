
from django.core.management.base import BaseCommand

from sla_management.tasks import monitor_sla_deadlines


class Command(BaseCommand):
    help = "Monitor ticket SLA deadlines and create escalations."

    def handle(self, *args, **options):
        result = monitor_sla_deadlines()

        self.stdout.write(
            self.style.SUCCESS(
                f"{result['message']} "
                f"New breaches detected: {result['breached_count']}"
            )
        )
