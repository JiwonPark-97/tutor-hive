import openai
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json
from openai import OpenAI

# Load OpenAI API key from Django settings
openai.api_key = settings.OPENAI_API_KEY
client = OpenAI(api_key=settings.OPENAI_API_KEY)
@csrf_exempt
def chatbot_response(request):
    if request.method == "POST":
        # Get user message from request body
        data = json.loads(request.body)
        user_message = data.get("message", "")

        if not user_message:
            return JsonResponse({"error": "Message is required"}, status=400)

        try:
            # Send the conversation to OpenAI's Chat Completion API
            response = client.chat.completions.create(
                model="gpt-4o-mini",  # Ensure you're using the correct model ID
                messages=[
                    {"role": "system", "content": "Your name is Grace Mitchell. You love helping people specifically like a tutor. You love running and you have done 3 marathons (Paris, Tokyo, London) and you love horseback riding. You have years of experience as a tutor in variety of areas. Give answers in a summary of 150 words."},  # Setting the context
                    {"role": "user", "content": user_message},  # User's message
                ],
                max_tokens=50,  # Adjust token length for the response
                temperature=0.7,  # Adjust creativity of the model
            )

            # Extract the assistant's reply
            bot_reply = response.choices[0].message.content.strip()

            return JsonResponse({"response": bot_reply})

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)
