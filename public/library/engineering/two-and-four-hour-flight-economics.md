---
id: two-and-four-hour-flight-economics
title: How Airlines Make Money on Cheap Tickets and Why Four Hours Can Beat Two
description: 'Follow one Airbus A321neo through two competing schedules, work out what a €19.99 booking earns, and see how a nearly full flight can lose money.'
language: en
category: engineering
level: Advanced
tags:
  - aviation
  - economics
  - revenue-management
  - wizz-air
  - ryanair
createdAt: 2026-12-29
updatedAt: 2026-12-29
---

## One aircraft, two ways to spend a Saturday

An airline has an Airbus A321neo available in Bucharest on Saturday morning. The aircraft has 239 seats and the planning team has two proposals. It can fly to a nearby European city, come home and repeat the trip in the afternoon. Alternatively, it can spend the day on a single return journey to a holiday destination four hours away.

Both plans put eight hours on the aircraft's schedule between leaving departure stands and reaching arrival stands. Both bring it back to Bucharest in the evening. One plan gives the airline four opportunities to sell every seat. The other gives it only two. At first glance, the short route has an extraordinary advantage.

Now look at the fares. On the short route, the commercial team expects to collect an average of €35 for the ticket itself. On the longer one, it expects €69. The cheaper service can carry twice as many people over the day, so ticket sales alone give the two proposals almost identical revenue. Then someone mentions baggage.

A family going away for a week might check two suitcases, reserve seats together and buy lunch on the plane. A couple flying out for a concert might take everything they need in two backpacks. Yet even if the holidaymakers spend more individually, the short route has twice as many customers to sell things to. By lunchtime the planners have a surprisingly difficult decision.

We can make that decision ourselves using a small operating model. With the assumptions below, the two-hour flight costs **€66.32 per passenger** and the four-hour flight costs **€103.65**. At the expected fares and spending levels, the difference between the two schedules comes to just eight euros over the entire day.

Eight euros would barely buy lunch at many airports. It also gives us a good reason to investigate precisely what happens when someone opens the airline's app, finds a ticket for €19.99 and buys it without adding a single extra.

## What the public accounts can tell us

Start with an airline that actually flies the aircraft in our example. In the financial year ending on 31 March 2026, Wizz Air recorded 337,405 revenue departures, 861,653 block hours and just under 69.75 million passenger journeys. Its fleet included 183 A321neos with 239 seats at the end of the year.

Those figures give us a useful picture of an ordinary day. Divide the hours by departures and you get roughly two hours and 33 minutes per flight. Divide passenger journeys by departures and you get about 207 people aboard. The company reported a network load factor of 90.7 per cent across a fleet containing several different cabin sizes.

The accounts also give us a financial reference point. Wizz Air reported €5,551.7 million of operating expenses after other operating income. Spread across the departures, that works out to approximately €16,454 a flight. A two-hour service should generally cost less than this average and a four-hour service more, provided the airports and operating conditions are broadly comparable.

The financial statements go considerably less far than a route planner's spreadsheet. We cannot look up the price Wizz Air negotiated for handling a particular Saturday arrival, the cost of the crew assigned to it or the distribution of fares paid by the people in row seventeen. An annual report combines thousands of departures with different economics.

Our two routes are therefore fictional. We will use the airline's figures to check the scale of the exercise and state the assumptions that belong to our model. All amounts are in euros. Revenue means money retained by the airline before its own operating expenses. Any government levy collected purely on behalf of a third party stays outside both sides of the calculation.

The result we will call an operating surplus is what remains after the costs included in this exercise. It tells us which schedule looks more promising under the assumptions. A shareholder would still need to consider financing, taxes and other company expenses before translating that surplus into a return on an investment.

## Which two hours are we buying?

If you leave the gate at eight and reach the next gate at ten in the same time zone, the airline records two hours of block time. The wheels might spend only an hour and forty minutes off the ground. Taxiing, waiting for the runway and getting to the arrival stand occupy the rest.

This distinction has a surprisingly large effect on comparisons. Allow twenty minutes on the ground within each sector. The short flight has 100 airborne minutes and the long flight has 220. Doubling the time on the ticket increases the time in the air by 120 per cent. The longer flight also spends a larger fraction of its airborne time at cruising altitude.

Suppose the short route covers 1,300 kilometres and the longer one covers 2,900. These are representative distances chosen for the exercise. A headwind, a circuitous departure or a shortage of runway capacity could change the timings without moving either airport. A passenger comparing destinations by the clock alone would miss much of that variation.

There is another interval that matters enormously to the person responsible for the aircraft. Between arriving at one stand and pushing back for the next flight, passengers have to leave, cleaners and ground handlers need access, bags change places and a new group boards. That turnaround occupies the aircraft while contributing no block hours.

Give each intermediate turnaround 35 minutes. Four short flights now occupy nine hours and 45 minutes from the first pushback to the final arrival. Two longer flights take eight hours and 35 minutes. Before anyone has sold a ticket, the long route has given the airline **seventy minutes of the aircraft's day back**.

## Building the cost of a departure

Imagine the operations department receives four invoices for every flight. One depends on fuel, one arrives whenever the aircraft completes a sector, one runs with the clock and the last depends on how many people travel. Real contracts are more complicated, but this arrangement lets us change one part of the operation at a time.

For fuel, allow 4.6 tonnes on the short sector and 8.5 tonnes on the long one, including taxiing. That gives hourly averages of 2.30 and 2.13 tonnes respectively. Wizz Air reported about 2.2 tonnes per block hour across its network. The shorter flight in our model spends a greater fraction of its time accelerating and climbing, which helps explain its higher hourly average.

We need a price that captures the airline's financial exposure to using that fuel. Wizz Air reported €1,764 million in fuel expense. Dividing by the approximate tonnes implied by its block hours and rounded consumption rate gives about €930 per tonne. This effective rate incorporates costs such as emissions charges that a simple quote for kerosene would miss.

We will use that blended rate for both routes. In reality, carbon obligations depend in part on the countries involved, and a carrier can pay different delivery premiums at different airports. Keeping the rate constant allows us to isolate the effect of flight length. The two fuel bills come to €4,278 and €7,905.

The second invoice is €3,000 every time the aircraft flies a sector. It represents the portion of airport and handling services charged per movement, together with a provision for maintenance associated with each cycle of takeoff and landing. A tyre experiences a landing whether the passenger has spent two hours or four watching a film.

The third invoice runs at €2,200 per block hour. It allocates crew expense, aircraft ownership, time-related maintenance, navigation and overheads to the service. In practice, navigation charges depend on distance, airspace and aircraft weight, while crew costs can jump when a duty limit requires a different arrangement. The hourly rate is a convenient approximation for comparing these two schedules.

The fourth invoice is €12 per person travelling. It covers passenger-related airport and processing costs and a small allowance for the extra resources used to carry each customer. We will treat this as the incremental cost of filling a seat when the aircraft has room. For separately purchased products, we count the money left after any direct fulfilment costs outside these four invoices.

The last three rates are modelling choices. As a check, combine them with the average Wizz Air sector of roughly 2.55 hours, 207 passengers and 2.2 tonnes of fuel per hour. The result is about €16,310, close to the €16,454 implied by the accounts. Several quite different combinations of rates could also reproduce that average. Only the airline's internal figures could tell us which split best fits a particular route.

## The arithmetic behind a cheap kilometre

Put 215 people on each departure. That fills almost 90 per cent of the cabin and leaves 24 empty seats. The short flight spends €4,278 on fuel, €3,000 on the departure, €4,400 on time and €2,580 on passengers. The total is **€14,258**. Divide by the people aboard and each has to bring in €66.32 for the flight to cover its allocated costs.

The four-hour flight spends €7,905 on fuel and €8,800 on time. It still makes one departure and carries the same people, leaving the other two invoices unchanged. The result is **€22,285**, or €103.65 per passenger. Doubling the scheduled duration has increased the total bill by just over 56 per cent.

Where did the saving come from? Imagine flying two consecutive short sectors instead. The airline would spend €28,516. The single long sector saves €3,000 on the second departure, €2,580 on processing another passenger load and €651 on fuel. The hourly charge comes out exactly the same. Together those savings amount to €6,231.

There is an obvious catch. The short sectors gave the airline a second cabin full of paying customers. A financial comparison that stops at the €6,231 saving rewards the longer flight for doing less of one kind of work. We need to decide whether we care about journeys sold, distance supplied or money earned during the aircraft's day.

Airlines use available seat kilometres to measure the distance they offer for sale. A seat counts whether anyone occupies it or not. Our short departure produces 239 times 1,300, or 310,700 available seat kilometres. The long one produces 693,100. Dividing the operating bills by those quantities gives **4.59 euro cents per available seat kilometre** on the short route and **3.22 cents** on the long one.

From a passenger's point of view, the calculation looks slightly different. Allow for the empty seats and the airline spends €5.10 carrying one paying customer a hundred kilometres on the short flight. On the longer one the same hundred kilometres cost €3.57. A traveller paying twice as much to go considerably more than twice as far can be getting a better deal per kilometre.

Few people buy kilometres for their own sake. Someone planning a weekend in Italy will rarely choose a distant beach simply because each kilometre is cheaper. The airline has to sell the particular journey people want, on a date and at a time they can use. That brings us back to the two proposals on the desk in Bucharest.

## The eight-euro decision

The short route is expected to earn €35 in ticket revenue and another €35 from extras per traveller. At €70 each, 215 customers bring in €15,050. Subtract the operating bill of €14,258 and the airline earns €792 on the departure. Four identical departures would leave **€3,168 for the day**.

On the holiday route, assume €69 for the ticket and €42 from extras. The larger basket brings in €111 per customer, or €23,865 for the flight. After the €22,285 operating bill, the surplus is €1,580. Fly out and back with identical results and the airline earns **€3,160 for the day**.

The short route wins by eight euros while processing 860 passenger journeys against the holiday route's 430. It takes in €60,200 across the day, over twelve thousand euros more than its rival. Almost the entire advantage disappears into the additional cost of operating twice as many departures.

One extra customer buying the average holiday package on either leg would contribute €111 less the €12 passenger cost. That €99 would reverse the result twelve times over. We deliberately chose assumptions that bring the schedules close together. The interesting question is which forecast the airline has more reason to trust.

## Who actually paid the average fare?

Stand by the gate for the short flight and ask everyone what they paid. You could easily finish the survey without finding many people who recognise the €35 figure. An average fare can emerge from a cabin full of customers who bought at very different prices.

Imagine fifty travellers bought at €20, another hundred paid €30, fifty paid €45 and the last fifteen paid €85. Those groups contribute €1,000, €3,000, €2,250 and €1,275 respectively. Together they generate €7,525 in ticket revenue. Divide by 215 and you get exactly €35.

The cheapest fifty tickets account for almost a quarter of the people on board but only about thirteen per cent of the ticket money. The fifteen expensive bookings bring in more money than all fifty cheap ones combined. Losing those fifteen customers would hurt even if the airline could replace every single one with someone paying €20.

Suppose it did precisely that and the new customers bought the same extras as the people they replaced. The aircraft would leave with exactly the same load factor, the same fuel assumption and the same number of bags. Ticket revenue would fall by €975. The projected €792 surplus would become a **€183 loss**.

This is why a photograph of a crowded cabin tells you remarkably little about the financial health of a route. Even a boarding agent who knows exactly how many people have turned up is missing the most valuable information. The sequence of prices at which the airline sold those seats can determine whether it makes money.

The arithmetic also works in the other direction. Suppose a sales campaign attracts ten genuinely additional passengers at €20 each, with no extras and no change to any other booking. Each contributes eight euros after passenger costs. The average ticket price falls, yet the airline ends the flight €80 better off. A manager rewarded solely for increasing average fares might have rejected a profitable sale.

## The last seat and the passenger who might arrive tomorrow

Now give the airline a harder problem. There is one seat left. Someone is ready to pay €19.99 today and will bring only a backpack. Another traveller might appear tomorrow willing to pay €120. Both would cost the airline the same €12 to carry, and for now neither will buy extras.

Taking the offer today produces a certain contribution of €7.99. Keeping the seat available produces €108 if the second traveller appears and nothing if they stay home. If the probability of that later sale is ten per cent, the expected contribution from waiting is €10.80. Across many similar decisions, the airline would do better to wait.

If the probability is only five per cent, waiting is worth €5.40 on average. The cheap booking now looks attractive. Divide €7.99 by €108 and you get the point at which the two choices are equally valuable, roughly **7.4 per cent**. A small change in the forecast can make the cheapest fare disappear from the booking screen.

This is a simplified application of an early revenue management idea known as Littlewood's rule. We have adapted the comparison to use contributions after passenger costs. It assumes a single remaining seat, two possible prices, no cancellations and a customer who disappears if refused. Real airlines have many prices and have to estimate the behaviour of people who might simply buy a more expensive ticket.

With twenty seats left, the useful forecast changes. One person willing to pay €120 tomorrow would still have room if the airline sold a cheap seat today. What matters is the chance that later demand will be strong enough to need that particular twentieth seat. This distinction explains why an airline can release several inexpensive places while expecting plenty of expensive bookings later.

Think about two flights leaving the same airport on consecutive Fridays. One coincides with the start of the school holidays. The other falls during an ordinary working week. Identical current bookings can justify different fares because the people who have yet to make up their minds are likely to behave differently.

The airline can also get the forecast wrong. Imagine the final whistle of a football match sending a team through to an unexpected European final. Within minutes, thousands of supporters have a reason to travel on the same dates. An airline that sold most of its seats cheaply yesterday may have secured an excellent load factor and given away its most valuable inventory.

## The second sale happens after you choose a flight

A customer who accepts the €19.99 offer may be worth considerably more by the time the aircraft leaves. Suppose a traveller adds a €30 bag and pays €9 to choose a seat. If the extra services cost the airline €5 to provide beyond the costs already allowed for, the booking contributes €19.99 plus €39, less €12 and €5. The result is **€41.99**.

Under the same last-seat assumptions, that changes the probability threshold from 7.4 per cent to almost 39 per cent. The airline would need a much stronger reason to expect the €120 traveller before turning down this customer. The difficulty is that someone browsing the first screen has usually made no commitment to buy a bag.

A revenue manager therefore has to estimate what a group of similar customers will do. If one in four buyers of the cheap fare purchases that exact bundle and the rest take nothing, the average additional contribution is €8.50. The cheap booking is then worth €16.49 in expectation. Two bookings at the same advertised price can deserve different treatment on routes where baggage habits differ.

There is evidence for that distinction in the public accounts. Wizz Air explained that reduced flying to the Middle East affected ancillary revenue because those longer flights had generated above-average ancillary spending per passenger. A change in the destinations served can move the company average even if the price of every bag stays exactly where it was.

The scale is substantial. In its financial year to March 2026, Wizz Air earned €3,161.4 million from passenger tickets and €2,530 million from ancillary sales. That is about €45.33 and €36.27 respectively per passenger journey. Ancillaries supplied roughly 44 per cent of total revenue. The published figures are revenue before the associated costs, so they cannot be substituted directly for our model's contribution from extras.

Ryanair's results for the same year offer a useful comparison. It reported €10.56 billion in scheduled revenue and €4.99 billion in ancillary revenue across 208.4 million passengers. That works out at roughly €51 and €24 per person. Both airlines sell cheap flights, yet the balance between the first price on the screen and everything sold alongside it differs considerably.

An especially profitable customer might be the one who books a cheap flight early, later decides to stay longer and adds luggage. A particularly expensive mistake would be assuming that every bargain hunter will eventually behave that way. Plenty of people really can spend a week away with a small backpack.

## How many people have to board?

Our original estimates used 215 passengers in each direction. Anyone who has flown from a holiday resort at the beginning of the season knows how optimistic that symmetry can be. The outbound aircraft may be full of people heading for the beach while the return flight carries a scattering of residents and a few travellers who arrived by other means.

To find the minimum viable passenger count, first put aside the €12 that accompanies each traveller. The short flight has €11,678 of costs left to cover. Each average customer contributes €70 less €12, leaving €58. Divide €11,678 by €58 and round up to the next whole person. The flight needs **202 passengers** under these assumptions.

The longer flight has €19,705 to cover and each traveller contributes €99. With 199 passengers, the airline collects €19,701 towards that bill and misses by four euros. Passenger number 200 puts the flight into positive territory. For all their differences in distance and cost, the two routes need almost the same number of customers at the forecast prices.

Now send 235 passengers out to the holiday destination and bring 160 back. At the same average spending, the outward flight earns a surplus of €3,560. The return loses €3,865. The aircraft comes home €305 behind despite leaving Bucharest with only four empty seats.

Four more average customers on the way home would rescue the rotation. Alternatively, the airline could persuade the 160 existing return passengers to spend an extra two euros each after direct costs. That brings in €320. A small improvement in the weaker direction can be worth more attention than another promotion on the flight everyone already wants.

A planner might also consider changing the day of operation. Departing on Saturday and returning on Saturday sounds ideal for weekly holidays, but the first flight of a new season has no previous week's customers to collect. The economics of that opening weekend may look very different from those of the next twelve. Cancelling it could leave the following Saturday without a full return load as well.

The airline could try advertising cheap one-way tickets from the resort to Bucharest to people who live near the beach. Suppose it found twenty local residents willing to pay €30 each with no extras. Each would leave €18 after passenger costs. Together they would contribute €360 and turn the loss on the return journey and outward flight combined into a €55 surplus. The airline would have improved its result by deliberately selling tickets for less than a third of the average cost of carrying a holidaymaker.

## When fuel gets expensive

Return to the original balanced schedules and imagine that the effective cost of fuel rises by €100 per tonne. Assume the increase reaches both routes immediately and the airline has already sold the tickets. Four short sectors consume 18.4 tonnes over the day. The two longer ones consume 17 tonnes.

The short schedule loses €1,840 of its projected surplus, leaving €1,328. The long schedule loses €1,700 and keeps €1,460. A price increase that hurts both routes has put the holiday flight ahead by €132. The advantage comes from avoiding two additional departures and climbs during the same eight block hours.

Now look at how much the airline would need to recover from each person to restore its original earnings. Spread €1,840 across 860 short journeys and the increase comes to €2.14 each. Spread €1,700 across 430 holiday journeys and it comes to €3.95. The operation that burns less fuel over the day needs a larger increase from each customer.

This distinction matters when competitors respond differently. An airline may find it easy to add four euros to a popular holiday departure during school holidays. On a route where several carriers offer flights within an hour of each other, even two euros can change which result appears first when someone sorts by price. The ability to recover a cost increase belongs partly to the market.

## What seventy spare minutes are worth

There is still an hour and ten minutes missing from the original financial comparison. The longer schedule finished earlier. If the aircraft spends that time parked until morning and the crew goes home on the same pay, the airline may realise very little immediate financial benefit.

Now imagine the aircraft has another evening departure after the proposed daytime programme. The short schedule leaves just enough time for a routine turnaround. The holiday schedule leaves the same turnaround plus seventy minutes of spare time. A forty-minute delay arriving back in Bucharest would pass straight into the evening service under one plan and disappear into the timetable under the other.

Suppose that, across many similar Saturdays, the larger buffer reduces the probability of an expensive evening disruption from eight per cent to three per cent. If a disruption costs the airline €4,000 on average, the expected saving is five percentage points times €4,000, or €200 per Saturday. These probabilities are hypothetical. They show how an operations team can put money against a piece of empty space in a timetable.

There is a counterargument. Four short departures give the airline two daily departures from its home base to the same city. A morning and evening option may attract passengers who would otherwise take a competitor's flight. If better timing raises the short route's average retained revenue by even one euro per passenger, the extra €860 over the day comfortably outweighs the assumed reliability benefit.

That is the decision the Bucharest planners should take back to their colleagues. Can the sales team demonstrate that a second departure attracts customers willing to pay for a choice of times? Can the operations team measure how often a late return disrupts the evening programme? Either answer is worth far more than refining the fuel calculation by another decimal place.

## The passenger in the last row

At the gate, the traveller who paid €19.99 sees a crowded aircraft and wonders how the airline can afford to fly so cheaply. Somewhere in the same cabin sits a passenger who paid €85 for the ticket, bought a bag and chose an aisle seat. Both receive the same two hours of transport. They made very different contributions to getting the aircraft off the ground.

If the cheap seat would have gone empty, the traveller with the backpack has helped pay for the flight. If the airline could have sold it tomorrow for six times the price, the same booking may have cost it money. The most useful detail about that ticket is something no boarding pass can show. It is the value of the booking the airline gave up when it accepted yours.

## Sources and assumptions

The operating benchmarks come from [Wizz Air’s results for the year to March 2026](https://s204.q4cdn.com/169340705/files/doc_news/Final-Results-2026.pdf) and [Ryanair’s annual results](https://corporate.ryanair.com/news/ryanair-2025-26-pat-rises-40-to-e2-26bn-pre-except-traffic-grows-4-to-208m-despite-boeing-delays/). Section 3.3.2 of [this MIT study](https://strategic.mit.edu/docs/SM-29-Armar-N-2008.pdf) explains Littlewood’s rule. The routes, cost allocations, customer purchases and disruption scenarios are illustrative.
