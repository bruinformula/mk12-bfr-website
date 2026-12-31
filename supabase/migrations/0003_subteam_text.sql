insert into public.subteams (id, blurb, makes) values
    ('aerodynamics', 'Uses the air to push the car into the ground, so it grips harder without getting much heavier.', 'Front wing, rear wing, underbody and bodywork'),
    ('chassis', 'Designs and builds the frame. It protects the driver, and every other part bolts to it.', 'The frame'),
    ('driver-interface', 'Makes everything the driver touches, and keeps them safe and comfortable while they use it.', 'Steering wheel, pedal box, brakes and driver safety'),
    ('suspension', 'Holds the wheels to the car and steers them. Most of the parts are machined by the subteam.', 'Suspension arms, uprights and steering'),
    ('vehicle-dynamics', 'Works out how the car should handle, then tests and tunes it on track until it does.', 'Handling targets, tires and setup'),
    ('drivetrain', 'Gets the motor’s power to the wheels. Without it, the car doesn’t move.', 'Differential, chain, sprockets and half shafts'),
    ('powertrain', 'Handles the mechanical side of storing and delivering power, and keeps all of it cool.', 'Battery pack, inverter, motor and cooling'),
    ('high-voltage', 'Designs the high voltage system that drives the car, and the electronics that watch over the battery.', 'Battery management system, converters and high voltage wiring'),
    ('low-voltage', 'Designs and tests circuit boards all over the car, including the one that shuts it down safely.', 'Shutdown system, dashboard and control unit boards'),
    ('software', 'Writes the code that drives the car, controls its torque and checks that it’s safe.', 'Vehicle control code and the dash display'),
    ('data-acquisition', 'Puts sensors on the car, then uses what they record to make it faster.', 'Sensors and what they record'),
    ('business', 'Raises the money and finds the sponsors, then makes sure it’s spent well.', 'Sponsorships, funding and the budget'),
    ('marketing', 'Decides how the team looks to everyone else, from the car’s livery to Instagram.', 'Livery, merch and social media'),
    ('edi', 'Equity, diversity and inclusion. A short description is coming from the team.', '');

  -- So a person can't be given a misspelled subteam.
alter table public.people
    add foreign key (subteam) references public.subteams (id);