from django.db import models
from django.contrib.auth.models import User, Group


class Admins(models.Model):
    uid = models.AutoField(db_column='uID', primary_key=True)  # Field name made lowercase.
    firstname = models.CharField(db_column='firstName', max_length=50, blank=True, null=True)  # Field name made lowercase.
    lastname = models.CharField(db_column='lastName', max_length=50, blank=True, null=True)  # Field name made lowercase.
    auth_user = models.ForeignKey('AuthUser', models.CASCADE)

    class Meta:
        managed = False
        db_table = 'Admins'


class Appointments(models.Model):
    apid = models.AutoField(db_column='apID', primary_key=True)  # Field name made lowercase.
    tutorid = models.ForeignKey('Tutors', models.CASCADE, db_column='tutorID')  # Field name made lowercase.
    studentid = models.ForeignKey('Students', models.CASCADE, db_column='studentID')  # Field name made lowercase.
    courseid = models.ForeignKey('Courses', models.CASCADE, db_column='courseID')  # Field name made lowercase.
    apdate = models.DateField(db_column='apDate')  # Field name made lowercase.
    starttime = models.TimeField(db_column='startTime')  # Field name made lowercase.
    endtime = models.TimeField(db_column='endTime')  # Field name made lowercase.
    status = models.CharField(max_length=9, blank=True, null=True)
    location = models.ForeignKey('Locations', models.CASCADE, db_column='location', null=False)

    class Meta:
        managed = False
        db_table = 'Appointments'
        # index appointment creation variables so lookup is faster
        indexes = [
            models.Index(fields=['apdate', 'starttime', 'endtime']),
        ]


class Avatars(models.Model):
    auth_user = models.OneToOneField('AuthUser', models.CASCADE, primary_key=True)
    avatar_id = models.IntegerField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'Avatars'


class Courses(models.Model):
    courseid = models.AutoField(db_column='courseID', primary_key=True)  # Field name made lowercase.
    abbr = models.CharField(max_length=50)
    coursenum = models.IntegerField(db_column='courseNum')  # Field name made lowercase.
    coursename = models.CharField(db_column='courseName', max_length=100)  # Field name made lowercase.
    location = models.ForeignKey('Locations', models.CASCADE, blank=True, null=True)
    active = models.BooleanField(db_column='active', null=False)

    class Meta:
        managed = False
        db_table = 'Courses'
        unique_together = (('abbr', 'coursenum'), ('abbr', 'coursenum'),)


class Feedback(models.Model):
    apid = models.ForeignKey(Appointments, models.CASCADE, db_column='apid')
    writerid = models.ForeignKey('AuthUser', models.CASCADE, db_column='writerid')
    receiverid = models.ForeignKey('AuthUser', models.CASCADE, db_column='receiverid', related_name='feedback_receiverid_set')
    content = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'Tutoring_feedback'
        constraints = [
            models.UniqueConstraint(
                fields=['apid', 'writerid', 'receiverid'],
                name='unique_feedback_per_writer_receiver_per_appointment'
            )
        ]

    def __str__(self):
        return f"Feedback from {self.writerid} to {self.receiverid} for Appointment {self.apid_id}"


class Locations(models.Model):
    id = models.AutoField(primary_key=True)  # Auto-generated unique ID (primary key)
    name = models.CharField(unique=True, max_length=255)  # Text field for the name
    active = models.BooleanField(null=False)

    def __str__(self):
        return self.name

    class Meta:
        managed = False
        db_table = 'Locations'


class Studentcourses(models.Model):
    scid = models.AutoField(db_column='scID', primary_key=True)  # Field name made lowercase.
    studentid = models.ForeignKey('Students', models.CASCADE, db_column='studentID')  # Field name made lowercase.
    courseid = models.ForeignKey(Courses, models.CASCADE, db_column='courseID')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'StudentCourses'
        unique_together = (('studentid', 'courseid'),)


class Students(models.Model):
    uid = models.AutoField(db_column='uID', primary_key=True)  # Field name made lowercase.
    firstname = models.CharField(db_column='firstName', max_length=50)  # Field name made lowercase.
    lastname = models.CharField(db_column='lastName', max_length=50)  # Field name made lowercase.
    auth_user = models.ForeignKey('AuthUser', models.CASCADE, blank=True, null=True)
    active = models.BooleanField(db_column='Active', null=False)

    class Meta:
        managed = False
        db_table = 'Students'


class Tutorapptavailability(models.Model):
    avid = models.AutoField(db_column='avID', primary_key=True)  # Field name made lowercase.
    tutorid = models.ForeignKey('Tutors', models.CASCADE, db_column='tutorID')  # Field name made lowercase.
    datofweek = models.CharField(db_column='datOfWeek', max_length=4)  # Field name made lowercase.
    starttime = models.TimeField(db_column='startTime')  # Field name made lowercase.
    endtime = models.TimeField(db_column='endTime')  # Field name made lowercase.
    location = models.ForeignKey('Locations', models.CASCADE, db_column='location', null=False)  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'TutorApptAvailability'
        unique_together = (('tutorid', 'datofweek', 'starttime', 'endtime'),)


class Tutoravailability(models.Model):
    avid = models.AutoField(db_column='avID', primary_key=True)  # Field name made lowercase.
    tutorid = models.ForeignKey('Tutors', models.CASCADE, db_column='tutorID')  # Field name made lowercase.
    datofweek = models.CharField(db_column='datOfWeek', max_length=4)  # Field name made lowercase.
    starttime = models.TimeField(db_column='startTime')  # Field name made lowercase.
    endtime = models.TimeField(db_column='endTime')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'TutorAvailability'
        unique_together = (('tutorid', 'datofweek', 'starttime', 'endtime'),)


class Tutorcourses(models.Model):
    tcid = models.AutoField(db_column='tcID', primary_key=True)  # Field name made lowercase.
    tutorid = models.ForeignKey('Tutors', models.CASCADE, db_column='tutorID')  # Field name made lowercase.
    courseid = models.ForeignKey(Courses, models.CASCADE, db_column='courseID')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'TutorCourses'
        unique_together = (('tutorid', 'courseid'),)


class Tutors(models.Model):
    uid = models.AutoField(db_column='uID', primary_key=True)  # Field name made lowercase.
    firstname = models.CharField(db_column='firstName', max_length=50)  # Field name made lowercase.
    lastname = models.CharField(db_column='lastName', max_length=50)  # Field name made lowercase.
    auth_user = models.ForeignKey('AuthUser', models.CASCADE, blank=True, null=True)
    active = models.BooleanField(db_column='Active', null=False)
    zoom_link = models.CharField(db_column='zoomLink', max_length=50, null=True)
    default_location = models.ForeignKey('Locations', models.CASCADE, db_column='defaultLocation', null=True)

    class Meta:
        managed = False
        db_table = 'Tutors'


class AuthGroup(models.Model):
    name = models.CharField(unique=True, max_length=150)

    class Meta:
        managed = False
        db_table = 'auth_group'


class AuthGroupPermissions(models.Model):
    id = models.BigAutoField(primary_key=True)
    group = models.ForeignKey(AuthGroup, models.CASCADE)
    permission = models.ForeignKey('AuthPermission', models.CASCADE)

    class Meta:
        managed = False
        db_table = 'auth_group_permissions'
        unique_together = (('group', 'permission'),)


class AuthPermission(models.Model):
    name = models.CharField(max_length=255)
    content_type = models.ForeignKey('DjangoContentType', models.CASCADE)
    codename = models.CharField(max_length=100)

    class Meta:
        managed = False
        db_table = 'auth_permission'
        unique_together = (('content_type', 'codename'),)


class AuthUser(models.Model):
    password = models.CharField(max_length=128)
    last_login = models.DateTimeField(blank=True, null=True)
    is_superuser = models.IntegerField()
    username = models.CharField(unique=True, max_length=150)
    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150)
    email = models.CharField(max_length=254)
    is_staff = models.IntegerField()
    is_active = models.IntegerField()
    date_joined = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'auth_user'


class AuthUserGroups(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(AuthUser, models.CASCADE)
    group = models.ForeignKey(AuthGroup, models.CASCADE)

    class Meta:
        managed = False
        db_table = 'auth_user_groups'
        unique_together = (('user', 'group'),)


class AuthUserUserPermissions(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(AuthUser, models.CASCADE)
    permission = models.ForeignKey(AuthPermission, models.CASCADE)

    class Meta:
        managed = False
        db_table = 'auth_user_user_permissions'
        unique_together = (('user', 'permission'),)


class AuthtokenToken(models.Model):
    key = models.CharField(primary_key=True, max_length=40)
    created = models.DateTimeField()
    user = models.OneToOneField(AuthUser, models.CASCADE)

    class Meta:
        managed = False
        db_table = 'authtoken_token'


class DjangoAdminLog(models.Model):
    action_time = models.DateTimeField()
    object_id = models.TextField(blank=True, null=True)
    object_repr = models.CharField(max_length=200)
    action_flag = models.PositiveSmallIntegerField()
    change_message = models.TextField()
    content_type = models.ForeignKey('DjangoContentType', models.CASCADE, blank=True, null=True)
    user = models.ForeignKey(AuthUser, models.CASCADE)

    class Meta:
        managed = False
        db_table = 'django_admin_log'


class DjangoContentType(models.Model):
    app_label = models.CharField(max_length=100)
    model = models.CharField(max_length=100)

    class Meta:
        managed = False
        db_table = 'django_content_type'
        unique_together = (('app_label', 'model'),)


class DjangoMigrations(models.Model):
    id = models.BigAutoField(primary_key=True)
    app = models.CharField(max_length=255)
    name = models.CharField(max_length=255)
    applied = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'django_migrations'


class DjangoSession(models.Model):
    session_key = models.CharField(primary_key=True, max_length=40)
    session_data = models.TextField()
    expire_date = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'django_session'



class StudentQueue(models.Model):
    student = models.ForeignKey(Students, on_delete=models.CASCADE)
    course = models.ForeignKey(Courses, on_delete=models.CASCADE, null=True) 
    position = models.PositiveIntegerField()  # Tracks position in queue
    tutor = models.ForeignKey(Tutors, null=True, blank=True, on_delete=models.SET_NULL)  # Null if waiting
    question = models.CharField(max_length=200, blank=True, null=True)  # Question with 200 characters limit
    description = models.CharField(max_length=100, blank=True, null=True)  # Description with 100 characters limit

    def __str__(self):
        db_table = 'StudentQueue'
        return f"{self.student} in {self.course} queue"


class TutorDuty(models.Model):
    tutor = models.ForeignKey(Tutors, on_delete=models.CASCADE, unique=True)
    location = models.ForeignKey(Locations, on_delete=models.CASCADE)
    helping = models.BooleanField(default=False)  # Tracks if a tutor is currently helping a student

    class Meta:
        unique_together = ('tutor', 'location')  # Ensures a tutor is on duty at one location at a time

    def __str__(self):
        db_table = 'TutorDuty'
        return f"{self.tutor} at {self.location}"

