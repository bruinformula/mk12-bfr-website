-- Today's words, copied from data-subteams.ts. The descriptions come from the
-- subteams table, so edits already made there are kept.
insert into public.pages (id, content)
select s.id, words.content || jsonb_build_object(
  'blurb', s.blurb, 'makes', s.makes, 'organized', s.organized)
from public.subteams s
join (values
('aerodynamics', '{
  "parts": [
    {
      "name": "Front wing",
      "text": "Pushes the front tires into the ground, and sets up the air for everything behind it."
    },
    {
      "name": "Rear wing",
      "text": "Pushes the rear tires into the ground."
    },
    {
      "name": "Underbody",
      "text": "Speeds up the air under the car, which pulls the car down."
    },
    {
      "name": "Bodywork",
      "text": "Covers the car and guides the air around it."
    }
  ],
  "steps": [
    {
      "title": "Draw it",
      "text": "Every wing starts as a model in SolidWorks."
    },
    {
      "title": "Test the air",
      "text": "Star-CCM+ simulates the airflow, and Ansys checks that the part is strong enough."
    },
    {
      "title": "Make it",
      "text": "We lay up the carbon fiber ourselves and machine parts in our own shop."
    }
  ],
  "friends": [
    {
      "team": "chassis",
      "text": "The wings and bodywork mount to the frame."
    }
  ]
}'::jsonb),
('chassis', '{
  "parts": [
    {
      "name": "Frame",
      "text": "Holds the whole car together and protects the driver."
    },
    {
      "name": "Mounts",
      "text": "Give every other subteam’s parts a solid place to bolt on."
    }
  ],
  "steps": [
    {
      "title": "Design it",
      "text": "The frame has to follow the competition’s safety rules and leave room for everyone’s parts."
    },
    {
      "title": "Test it",
      "text": "Simulations show how strong it is and how much it twists. A good frame barely twists."
    },
    {
      "title": "Build it",
      "text": "We make it in our own shop, with outside help where we need it."
    }
  ],
  "friends": [
    {
      "team": "vehicle-dynamics",
      "text": "The two agree early on what the car needs to do and the main measurements that get it there."
    },
    {
      "team": "suspension",
      "text": "The suspension bolts to the frame, so the two are designed together."
    },
    {
      "team": "aerodynamics",
      "text": "The wings and bodywork mount to the frame."
    },
    {
      "team": "driver-interface",
      "text": "The frame is built around the driver, the seat and the pedals."
    }
  ]
}'::jsonb),
('driver-interface', '{
  "parts": [
    {
      "name": "Steering wheel",
      "text": "How the driver steers."
    },
    {
      "name": "Pedal box",
      "text": "Holds the pedals that speed the car up and slow it down."
    },
    {
      "name": "Brakes",
      "text": "Stop the car."
    },
    {
      "name": "Seat and safety gear",
      "text": "Hold the driver in place and keep them safe."
    }
  ],
  "steps": [
    {
      "title": "Fit the driver",
      "text": "If they can’t reach something or get sore, they can’t drive their best."
    },
    {
      "title": "Design the controls",
      "text": "New projects include a custom steering wheel."
    },
    {
      "title": "Keep the brakes cool",
      "text": "We work on how hot the brake discs get, lap after lap."
    }
  ],
  "friends": [
    {
      "team": "chassis",
      "text": "The frame is built around the driver, the seat and the pedals."
    },
    {
      "team": "suspension",
      "text": "Driver Interface makes the steering wheel. Suspension makes what it turns."
    }
  ]
}'::jsonb),
('suspension', '{
  "parts": [
    {
      "name": "Suspension arms",
      "text": "Connect the wheels to the frame and let them move over bumps."
    },
    {
      "name": "Uprights",
      "text": "Hold each wheel in place at the end of the arms."
    },
    {
      "name": "Steering",
      "text": "Turns the driver’s hands into the angle of the front wheels."
    }
  ],
  "steps": [
    {
      "title": "Hit the targets",
      "text": "Vehicle Dynamics says how the car should handle. We design parts that get it there."
    },
    {
      "title": "Take out weight",
      "text": "Each part gets as light as it can while still surviving the hardest corner."
    },
    {
      "title": "Machine it",
      "text": "We make most of our parts ourselves, so you learn what’s realistic to make."
    }
  ],
  "friends": [
    {
      "team": "vehicle-dynamics",
      "text": "Vehicle Dynamics sets the handling targets. Suspension designs parts that hit them."
    },
    {
      "team": "chassis",
      "text": "The suspension bolts to the frame, so the two are designed together."
    },
    {
      "team": "driver-interface",
      "text": "Driver Interface makes the steering wheel. Suspension makes what it turns."
    }
  ]
}'::jsonb),
('vehicle-dynamics', '{
  "parts": [
    {
      "name": "Handling targets",
      "text": "Tell the other subteams what the car needs to do."
    },
    {
      "name": "Tires",
      "text": "The only parts that touch the road, so everything we do works through them."
    },
    {
      "name": "Setup",
      "text": "The adjustments that suit the car to a track."
    }
  ],
  "steps": [
    {
      "title": "Model it",
      "text": "We predict how the car will handle before it exists."
    },
    {
      "title": "Test it",
      "text": "Then we take it to the track and see if we were right."
    },
    {
      "title": "Tune it",
      "text": "We adjust the car until it’s as fast as it can be at competition."
    }
  ],
  "friends": [
    {
      "team": "suspension",
      "text": "Vehicle Dynamics sets the handling targets. Suspension designs parts that hit them."
    },
    {
      "team": "chassis",
      "text": "The two agree early on what the car needs to do and the main measurements that get it there."
    },
    {
      "team": "drivetrain",
      "text": "How power reaches the wheels changes how the car handles."
    },
    {
      "team": "data-acquisition",
      "text": "The data shows whether the car handles as planned."
    }
  ]
}'::jsonb),
('drivetrain', '{
  "parts": [
    {
      "name": "Chain and sprockets",
      "text": "Carry power back from the motor, and set the gearing."
    },
    {
      "name": "Differential",
      "text": "Lets the two rear wheels turn at different speeds in a corner."
    },
    {
      "name": "Half shafts",
      "text": "Carry the power out to each rear wheel."
    }
  ],
  "steps": [
    {
      "title": "Pick the gearing",
      "text": "More pull off the line means less top speed. We find the best balance."
    },
    {
      "title": "Waste nothing",
      "text": "Power lost on the way to the wheels is speed we don’t get."
    },
    {
      "title": "Make it last",
      "text": "It has to be light and still survive a whole race."
    }
  ],
  "friends": [
    {
      "team": "powertrain",
      "text": "Powertrain provides the motor. Drivetrain gets its power to the wheels."
    },
    {
      "team": "vehicle-dynamics",
      "text": "How power reaches the wheels changes how the car handles."
    }
  ]
}'::jsonb),
('powertrain', '{
  "parts": [
    {
      "name": "Battery pack",
      "text": "Stores the energy for the whole race. The rules call it the accumulator."
    },
    {
      "name": "Inverter",
      "text": "Turns the battery’s power into the kind the motor uses."
    },
    {
      "name": "Motor",
      "text": "Turns electricity into motion."
    },
    {
      "name": "Cooling",
      "text": "Liquid keeps the motor and inverter from overheating."
    }
  ],
  "steps": [
    {
      "title": "Fit it in",
      "text": "The pack is big and heavy, so where it goes affects the whole car."
    },
    {
      "title": "Cool it",
      "text": "We design how heat gets out of the battery, the motor and the inverter."
    },
    {
      "title": "Wire it up safely",
      "text": "We work with High Voltage on everything electrical, inside the pack and out."
    }
  ],
  "friends": [
    {
      "team": "drivetrain",
      "text": "Powertrain provides the motor. Drivetrain gets its power to the wheels."
    },
    {
      "team": "high-voltage",
      "text": "Powertrain builds the battery pack. High Voltage designs the electronics inside."
    }
  ]
}'::jsonb),
('high-voltage', '{
  "parts": [
    {
      "name": "Battery management system",
      "text": "Our own circuit board. It watches the battery and keeps it safe."
    },
    {
      "name": "Converters",
      "text": "Step the battery’s high voltage down for the smaller electronics."
    },
    {
      "name": "Ready-to-move light",
      "text": "Warns everyone nearby that the car can drive."
    }
  ],
  "steps": [
    {
      "title": "Map it out",
      "text": "We plan how high voltage gets around the car."
    },
    {
      "title": "Design the boards",
      "text": "We design our own circuit boards."
    },
    {
      "title": "Keep it simple",
      "text": "Fewer things to go wrong makes a safer, more reliable car."
    }
  ],
  "friends": [
    {
      "team": "powertrain",
      "text": "Powertrain builds the battery pack. High Voltage designs the electronics inside."
    },
    {
      "team": "low-voltage",
      "text": "Low Voltage’s shutdown system can cut High Voltage’s power."
    }
  ]
}'::jsonb),
('low-voltage', '{
  "parts": [
    {
      "name": "Shutdown system",
      "text": "Cuts the power if something goes wrong."
    },
    {
      "name": "Dashboard board",
      "text": "Runs the screen in front of the driver."
    },
    {
      "name": "Control unit board",
      "text": "The hardware that Software’s code runs on."
    },
    {
      "name": "Data boards",
      "text": "Collect readings from around the car."
    }
  ],
  "steps": [
    {
      "title": "Work it out",
      "text": "Solve the circuit on paper, then simulate it."
    },
    {
      "title": "Put it together",
      "text": "Build the board from basic parts."
    },
    {
      "title": "Test it",
      "text": "Find the problem on the bench, not on the track."
    }
  ],
  "friends": [
    {
      "team": "high-voltage",
      "text": "Low Voltage’s shutdown system can cut High Voltage’s power."
    },
    {
      "team": "software",
      "text": "Low Voltage designs the boards. Software writes the code that runs on them."
    },
    {
      "team": "data-acquisition",
      "text": "Low Voltage designs the boards that collect the data."
    }
  ]
}'::jsonb),
('software', '{
  "parts": [
    {
      "name": "Vehicle control unit",
      "text": "Decides how much torque the motor makes, and checks that the car is safe to drive."
    },
    {
      "name": "Dash display",
      "text": "Shows the driver what the car is doing, and records it."
    },
    {
      "name": "Data tools",
      "text": "Turn the recordings into graphs the team can use."
    }
  ],
  "steps": [
    {
      "title": "Drive the car",
      "text": "Our code sits between the driver’s foot and the motor."
    },
    {
      "title": "Record it",
      "text": "The car logs what it does while it runs."
    },
    {
      "title": "Make sense of it",
      "text": "We build the tools that show what happened, live and after the race."
    }
  ],
  "friends": [
    {
      "team": "low-voltage",
      "text": "Low Voltage designs the boards. Software writes the code that runs on them."
    },
    {
      "team": "data-acquisition",
      "text": "Software builds the tools for looking at the data."
    }
  ]
}'::jsonb),
('data-acquisition', '{
  "parts": [
    {
      "name": "Sensors",
      "text": "Measure what the car is doing while it drives."
    },
    {
      "name": "Recordings",
      "text": "Show where the car is fast, where it isn’t, and why."
    }
  ],
  "steps": [
    {
      "title": "Measure",
      "text": "Put the right sensors in the right places."
    },
    {
      "title": "Record",
      "text": "Collect the data while the car runs."
    },
    {
      "title": "Use it",
      "text": "Find what to change to make the car faster."
    }
  ],
  "friends": [
    {
      "team": "low-voltage",
      "text": "Low Voltage designs the boards that collect the data."
    },
    {
      "team": "software",
      "text": "Software builds the tools for looking at the data."
    },
    {
      "team": "vehicle-dynamics",
      "text": "The data shows whether the car handles as planned."
    }
  ]
}'::jsonb),
('business', '{
  "parts": [
    {
      "name": "Sponsorships",
      "text": "Find companies that want to back the team, and keep in touch with them."
    },
    {
      "name": "Funding",
      "text": "Apply for grants and other money."
    },
    {
      "name": "Budget",
      "text": "Make sure each subteam’s spending is planned."
    },
    {
      "name": "Online store",
      "text": "Sell team merch to raise money."
    }
  ],
  "steps": [],
  "friends": [
    {
      "team": "marketing",
      "text": "Business finds the sponsors. Marketing shows them off."
    }
  ]
}'::jsonb),
('marketing', '{
  "parts": [
    {
      "name": "Livery",
      "text": "What the car looks like on race day."
    },
    {
      "name": "Merch",
      "text": "What the team and its fans wear."
    },
    {
      "name": "Social media",
      "text": "Shows everyone what we’re building."
    }
  ],
  "steps": [],
  "friends": [
    {
      "team": "business",
      "text": "Business finds the sponsors. Marketing shows them off."
    }
  ]
}'::jsonb),
('edi', '{
  "parts": [],
  "steps": [],
  "friends": []
}'::jsonb)
) as words (id, content) on words.id = s.id;

insert into public.page_history (page, version, content, published_by)
select id, version, content, 'setup' from public.pages;
