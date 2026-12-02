
from django.db import models


class ContactMessage(models.Model):

    TOPIC_CHOICES = [
        ('course_enquiry', 'Course Enquiry'),
        ('payment_issue', 'Payment Issue'),
        ('course_access', 'Course Access'),
        ('mentorship', '1:1 Mentorship'),
        ('refund_request', 'Refund Request'),
        ('other', 'Other Question'),
    ]

    STATUS_CHOICES = [
        ('new', 'New'),
        ('in_progress', 'In Progress'),
        ('resolved', 'Resolved'),
    ]

    topic = models.CharField(
        max_length=50,
        choices=TOPIC_CHOICES
    )

    name = models.CharField(max_length=150)

    email = models.EmailField()

    phone = models.CharField(
        max_length=20,
        blank=True
    )

    message = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='new'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} - {self.get_topic_display()}"
