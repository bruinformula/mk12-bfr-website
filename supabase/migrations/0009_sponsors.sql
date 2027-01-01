-- The sponsor list. Run this only after the code that knows about it is live:
-- an older version of the site stops building once the sponsors are in public.pages.

-- 1. Business edits the sponsors too, besides directors and committee heads.
create or replace function private.can_edit(page text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.people
    where email = lower(auth.jwt() ->> 'email')
      and (role in ('director', 'committee_head')
        or subteam = page
        or (page = 'sponsors' and subteam = 'business'))
  );
$$;

-- 2. Limits. A logo is a file in public/logos/ or one uploaded in the editor.
create function private.sponsor_fits(sponsor jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    private.fits(sponsor -> 'name', 80)
    and trim(sponsor ->> 'name') <> ''
    and (sponsor -> 'about' is null or private.fits(sponsor -> 'about', 160))
    -- Only web addresses, so a link can't run code.
    and (sponsor -> 'href' is null or (
      private.fits(sponsor -> 'href', 300)
      and sponsor ->> 'href' ~* '^https?://([a-z0-9-]+[.])+[a-z]{2,}([/?#][^[:space:]"<>]*)?$'))
    and sponsor #>> '{logo,src}' ~
      '^(/logos/[a-z0-9-]+[.](webp|jpg|png|svg)|sponsors/[0-9a-f-]{36}[.](webp|jpg|png))$'
    and jsonb_typeof(sponsor #> '{logo,w}') = 'number'
    and jsonb_typeof(sponsor #> '{logo,h}') = 'number'
    and (sponsor #>> '{logo,w}')::numeric between 1 and 10000
    and (sponsor #>> '{logo,h}')::numeric between 1 and 10000,
    false);
$$;

create function private.sponsors_fit(content jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    octet_length(content::text) < 100000
    and jsonb_array_length(content -> 'first') <= 10
    and jsonb_array_length(content -> 'second') <= 60
    and jsonb_array_length(content -> 'third') <= 100
    and jsonb_array_length(content -> 'donors') <= 100
    and not exists (
      select 1 from jsonb_array_elements(
        (content -> 'first') || (content -> 'second') || (content -> 'third')) x
      where not private.sponsor_fits(x))
    and not exists (
      select 1 from jsonb_array_elements(content -> 'donors') x
      where not (private.fits(x, 80) and trim(x #>> '{}') <> '')),
    false);
$$;

-- The other pages keep the limits they have.
alter table public.pages drop constraint pages_content_check;
alter table public.pages add constraint pages_content_check check (
  case when id = 'sponsors' then private.sponsors_fit(content)
  else private.page_fits(content) end);

-- 3. Publishing works the same, but the sponsors have no description to fill in.
create or replace function public.publish_page(
  page_id text, new_content jsonb, from_version int
) returns int
language plpgsql security definer set search_path = '' as $$
declare
  new_version int;
begin
  if not private.can_edit(page_id) then
    raise exception 'You can''t edit this page.' using errcode = '42501';
  end if;
  if page_id <> 'sponsors' and trim(coalesce(new_content ->> 'blurb', '')) = '' then
    raise exception 'The description can''t be empty.';
  end if;

  update public.pages
    set content = new_content, version = version + 1
    where id = page_id and version = from_version
    returning version into new_version;
  if new_version is null then
    raise exception 'Someone else published this page first.'
      using errcode = 'PT409';
  end if;

  insert into public.page_history (page, version, content, published_by)
  values (page_id, new_version, new_content,
    coalesce(auth.jwt() ->> 'email', 'dashboard'));
  return new_version;
end;
$$;

-- 4. Today's sponsors, copied from data-sponsors.ts.
insert into public.pages (id, content) values ('sponsors', $json$
{
  "first": [
    {"name":"Rivian","logo":{"src":"/logos/rivian.webp","w":3680,"h":772},"href":"https://rivian.com/","about":"Makes electric adventure vehicles."},
    {"name":"Northrop Grumman","logo":{"src":"/logos/northrop-grumman.webp","w":1364,"h":320},"href":"https://www.northropgrumman.com/","about":"Works on hard problems in space, aeronautics, defense and cyberspace."}
  ],
  "second": [
    {"name":"Arnaco Industrial Coatings","logo":{"src":"/logos/arnaco-industrial-coatings.webp","w":328,"h":151},"href":"https://aicindustrialcoatings.com/","about":"Powder coats metal, from car parts to patio furniture."},
    {"name":"The Green Initiative Fund at UCLA","logo":{"src":"/logos/the-green-initiative-fund-at-ucla.webp","w":1023,"h":425},"href":"https://www.tgif.ucla.edu/","about":"Funds sustainability projects at UCLA."},
    {"name":"UCLA Architecture & Urban Design","logo":{"src":"/logos/ucla-architecture-and-urban-design.webp","w":1544,"h":452},"href":"https://www.aud.ucla.edu/","about":"Teaches and studies architecture, from affordable housing to climate adaptation."},
    {"name":"VR3 Engineering","logo":{"src":"/logos/vr3-engineering.webp","w":333,"h":83},"href":"https://vr3.ca/","about":"Notches, bends and welds tube for custom and prototype projects."},
    {"name":"Performance Water Jet","logo":{"src":"/logos/performance-water-jet.webp","w":381,"h":661},"href":"https://www.performancewaterjet.com/","about":"Cuts precise parts with water jets, mainly for aerospace."},
    {"name":"David Engineering & Manufacturing","logo":{"src":"/logos/david-engineering-and-manufacturing.webp","w":1019,"h":162},"href":"https://davidengineering.com/","about":"Laser cuts, stamps, welds and machines metal. Started in 1972."},
    {"name":"Current Electric Vehicles","logo":{"src":"/logos/current-electric-vehicles.webp","w":676,"h":291},"href":"https://current-la.com/","about":"Converts vintage cars to electric in Los Angeles."},
    {"name":"Precision Industrial Manufacturers","logo":{"src":"/logos/precision-industrial-manufacturers.webp","w":168,"h":125},"href":"https://precisionmanufacturers.com/","about":"Builds conveyors, equipment and machined parts for food, drink and drug makers."},
    {"name":"Tektronix","logo":{"src":"/logos/tektronix.webp","w":2139,"h":397},"href":"https://www.tek.com/","about":"Makes test and measurement equipment."},
    {"name":"VectorNav","logo":{"src":"/logos/vectornav.webp","w":1430,"h":205},"href":"https://www.vectornav.com/","about":"Makes inertial navigation systems."},
    {"name":"TaylorMade Golf","logo":{"src":"/logos/taylormade-golf.webp","w":736,"h":147},"href":"https://www.taylormadegolf.com/","about":"Designs and makes golf equipment in Carlsbad, California."},
    {"name":"SprintRay","logo":{"src":"/logos/sprintray.webp","w":1042,"h":209},"href":"https://sprintray.com/","about":"Makes 3D printers, software and materials for dentists."},
    {"name":"Amazon Annapurna Labs","logo":{"src":"/logos/amazon-annapurna-labs.webp","w":736,"h":142},"href":"https://www.amazon.com/","about":"Designs the custom chips that power AWS."},
    {"name":"Humanetics","logo":{"src":"/logos/humanetics.webp","w":1561,"h":248},"href":"https://www.humaneticsgroup.com/","about":"An industrial technology group that engineers for critical environments."},
    {"name":"North American Composites","logo":{"src":"/logos/north-american-composites.webp","w":652,"h":160},"href":"https://nacomposites.com/","about":"Supplies composite materials and equipment across the U.S. and Canada."},
    {"name":"Coastal Enterprises","logo":{"src":"/logos/coastal-enterprises.webp","w":942,"h":215},"href":"https://precisionboard.com/","about":"Makes Precision Board, a rigid foam used for molds, tooling and composite layups."},
    {"name":"UCLA Undergraduate Students Association Council","logo":{"src":"/logos/ucla-undergraduate-students-association-council.webp","w":701,"h":1302},"href":"https://www.usac.ucla.edu/","about":"UCLA’s undergraduate student government."},
    {"name":"Tesla","logo":{"src":"/logos/tesla.webp","w":420,"h":546},"href":"https://www.tesla.com/","about":"Makes electric cars and solar energy products."}
  ],
  "third": [
    {"name":"Going Rapid","logo":{"src":"/logos/going-rapid.webp","w":627,"h":100},"href":"https://grprototypes.com/"},
    {"name":"RapidHarness","logo":{"src":"/logos/rapidharness.webp","w":2945,"h":460},"href":"https://rapidharness.com/"},
    {"name":"Nominal","logo":{"src":"/logos/nominal.webp","w":1924,"h":286}},
    {"name":"SendCutSend","logo":{"src":"/logos/sendcutsend.webp","w":2382,"h":433},"href":"https://sendcutsend.com/"},
    {"name":"Wilwood","logo":{"src":"/logos/wilwood.webp","w":601,"h":123},"href":"https://www.wilwood.com/"},
    {"name":"AISLER","logo":{"src":"/logos/aisler.webp","w":800,"h":181},"href":"https://aisler.net/"},
    {"name":"General Matter","logo":{"src":"/logos/general-matter.webp","w":1285,"h":169},"href":"https://generalmatter.com/"},
    {"name":"SolidWorks","logo":{"src":"/logos/solidworks.webp","w":607,"h":128},"href":"https://www.solidworks.com/"},
    {"name":"Axiom Materials","logo":{"src":"/logos/axiom-materials.webp","w":781,"h":231},"href":"https://axiommaterials.com/"},
    {"name":"Siemens","logo":{"src":"/logos/siemens.webp","w":1042,"h":169},"href":"https://www.siemens.com/"},
    {"name":"P5 Graphics & Displays","logo":{"src":"/logos/p5-graphics-and-displays.webp","w":1579,"h":390},"href":"https://p5graphics.net/"},
    {"name":"PCB Power","logo":{"src":"/logos/pcb-power.webp","w":905,"h":441},"href":"https://www.pcbpower.com/"},
    {"name":"Continental Heat Treating","logo":{"src":"/logos/continental-heat-treating.webp","w":888,"h":390},"href":"https://continentalht.com/"},
    {"name":"Sensirion","logo":{"src":"/logos/sensirion.webp","w":502,"h":57},"href":"https://sensirion.com/"},
    {"name":"Wescom Credit Union","logo":{"src":"/logos/wescom-credit-union.webp","w":1029,"h":225},"href":"https://www.wescom.org/"},
    {"name":"RapidDirect","logo":{"src":"/logos/rapiddirect.webp","w":922,"h":311},"href":"https://www.rapiddirect.com/"},
    {"name":"Insta360","logo":{"src":"/logos/insta360.webp","w":3410,"h":723},"href":"https://www.insta360.com/"},
    {"name":"Tiodize","logo":{"src":"/logos/tiodize.webp","w":866,"h":595},"href":"https://www.tiodize.com/"},
    {"name":"General Sealants","logo":{"src":"/logos/general-sealants.webp","w":546,"h":339},"href":"https://generalsealants.com/"},
    {"name":"Ansys","logo":{"src":"/logos/ansys.webp","w":759,"h":389},"href":"https://www.ansys.com/"},
    {"name":"VI-grade","logo":{"src":"/logos/vi-grade.webp","w":982,"h":312},"href":"https://www.vi-grade.com/"},
    {"name":"Chem-Trend","logo":{"src":"/logos/chem-trend.webp","w":1008,"h":418},"href":"https://chemtrend.com/"},
    {"name":"FK Rod Ends","logo":{"src":"/logos/fk-rod-ends.webp","w":413,"h":203},"href":"https://www.fkrodends.com/"},
    {"name":"JLCCNC","logo":{"src":"/logos/jlccnc.webp","w":928,"h":618},"href":"https://jlccnc.com/"},
    {"name":"Hawkeye Industries","logo":{"src":"/logos/hawkeye-industries.webp","w":162,"h":85},"href":"https://hawkeyeind.com/"},
    {"name":"Filazoo","logo":{"src":"/logos/filazoo.webp","w":636,"h":541},"href":"https://filazoo.com/"},
    {"name":"DigiKey","logo":{"src":"/logos/digikey.webp","w":2396,"h":695},"href":"https://www.digikey.com/"},
    {"name":"Camptech II Circuits","logo":{"src":"/logos/camptech-ii-circuits.webp","w":894,"h":237},"href":"https://camptechii.com/"},
    {"name":"Associated Gear","logo":{"src":"/logos/associated-gear.webp","w":405,"h":117},"href":"https://www.associatedgearusa.com/"},
    {"name":"SKF","logo":{"src":"/logos/skf.webp","w":3810,"h":923},"href":"https://www.skf.com/"},
    {"name":"AIL Immigration Law","logo":{"src":"/logos/ail-immigration-law.webp","w":4801,"h":2692},"href":"https://www.ail.law/"},
    {"name":"The Sensor Connection","logo":{"src":"/logos/the-sensor-connection.webp","w":214,"h":80},"href":"https://thesensorconnection.com/"},
    {"name":"Anduril","logo":{"src":"/logos/anduril.webp","w":3901,"h":726},"href":"https://www.anduril.com/"},
    {"name":"Gene Haas Foundation","logo":{"src":"/logos/gene-haas-foundation.webp","w":1546,"h":1464},"href":"https://www.ghaasfoundation.org/"},
    {"name":"UCLA Samueli School of Engineering","logo":{"src":"/logos/ucla-samueli-school-of-engineering.webp","w":929,"h":180},"href":"https://samueli.ucla.edu/"}
  ],
  "donors": ["Jay LeBoff","Lori Janssen","Noah Truong","Jonathan Huang","Armaan Chopra","The Kasmalkar Family","The Venkitesh Family","The Yang Family","the Joseph Beggs Foundation for Kinematics"]
}
$json$::jsonb);

insert into public.page_history (page, version, content, published_by)
select id, version, content, 'setup' from public.pages where id = 'sponsors';
