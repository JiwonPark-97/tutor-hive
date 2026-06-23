from behave import given, when, then
from django.urls import reverse
from django.test import Client
from django.contrib.auth.models import User
from selenium import webdriver
from selenium.webdriver.common.by import By


@given("I am on the login page")
def step_on_login_page(context):
    context.client = Client()
    context.response = context.client.get(reverse("login"))
    context.browser = webdriver.Chrome()  # or any other WebDriver you prefer
    context.browser.get("http://127.0.0.1:8000/")

@when("I enter a valid username and password")
def step_enter_valid_credentials(context):
    User.objects.create_user(username="john_doe", password="password123")
    context.response = context.client.post(
        reverse("login"),
        {"username": "john_doe", "password": "password123","next": "/appointments/"},
    )

@when("I enter an invalid username and password")
def step_enter_invalid_credentials(context):
    context.response = context.client.post(
        reverse("login"),
        {"username": "fake_user", "password": "wrongpassword","next": "/appointments/"},
    )

@then("I should see the appointments page")
def step_see_dashboard(context):
    assert context.response.status_code == 302  # Redirect after successful login
    assert context.response.url == reverse("my_appointments")  # Check the redirect

@then("I should see an error message")
def step_see_error_message(context):
    assert "Username and password do not match" in context.response.content.decode()
    
@then("I should see the Profile page")
def step_see_profile_page(context):
    assert context.response.status_code == 302
    assert context.response.url == reverse("profile")
    
@then("I enter a valid username and password with next being profile page")
def step_enter_credentials_with_profile_as_next(context):
    User.objects.create_user(username="john_doe", password="password123")
    context.response = context.client.post(
        reverse("login"),
        {"username": "john_doe", "password": "password123","next": "/profile/"},
    )
    
@when("I click on Profile button")
def step_click_profile_button(context):
    profile_button = context.browser.find_element(By.CLASS_NAME, "profile_button")
    profile_button.click()
    context.response = context.browser.current_url

@then("I should see the login page")
def step_see_login_page_after_redirect(context):
    current_url = context.browser.current_url
    next_url = context.browser.find_element(By.NAME,'next').get_attribute('value')
    print(current_url)
    print(next_url)
    assert "profile" in current_url, "Did not redirect to the expected login page."
    assert next_url in current_url, f"Expected redirection to {next_url}, but got {current_url}"