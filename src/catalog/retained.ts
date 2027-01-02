import resources from '../resource-catalog.json';
import palettes from '../catalog-themes.json';
import families from '../design-families.json';
import type { ThemeRecord } from './model';

type Resource = {
  id: string; name: string; description: string; purpose: string; category: string;
  kind: string; license: string; entrypoint: string; fileCount?: number; preview?: unknown;
};
type Palette = {
  title: string; scheme: string; category?: string; license?: string; sourceUri?: string;
  sourcePreviewUrl?: string; modes: Record<'light' | 'dark', { tokens: Record<string, string> }>;
};

type RetainedDesignNotes = Pick<ThemeRecord['design'], 'summary' | 'composition' | 'typography' | 'materials' | 'useCases'> & {
  description: string;
};

// These bounded summaries come from recorded package metadata, not rendered or rights claims.
const sourceBackedDesignNotes: Partial<Record<string, RetainedDesignNotes>> = {
  'draft-aster-botanics': {
    description: 'A recorded botanical packaging portfolio study centered on a square package stage, three selectable studies, and material notes.',
    summary: 'The recorded composition moves from a compact editorial header to a square stage and three package studies. Material notes specify warm paper, olive ink, fine rules, and a restrained clay accent; typography notes name Inter for reading and Georgia for package art.',
    composition: ['A compact studio header and editorial proposition lead to a centered square stage, then three selectable package studies and a changing material note.'],
    typography: ['Inter for the reading interface; restrained Georgia only in authored package art.'],
    materials: ['Warm paper and olive ink with fine printed rules and a restrained clay accent; the product stage stays pale in both recorded modes.'],
    useCases: ['Botanical packaging portfolio studies.'],
  },
  'draft-baseline-artistic': {
    description: 'A recorded fictional ceramics studio portfolio with an asymmetric cover, staggered object studies, and a local commission-draft form.',
    summary: 'The recorded layout pairs Georgia headings and numbered captions with staggered artwork columns and ruled making steps. Material notes call for warm studio paper, quiet ink, fine rules, and slightly asymmetric corners.',
    composition: ['An asymmetric cover leads to numbered captions, staggered artwork columns, and ruled making steps; the recorded mobile reading sequence is one column.'],
    typography: ['Georgia / Times New Roman for display; Inter / system fallback for interface text.'],
    materials: ['Warm studio paper, quiet ink, fine rules, slightly asymmetric corners, and outlined 48px main actions.'],
    useCases: ['Ceramics studio portfolios for collectors and people considering a personal commission.'],
  },
  'draft-after-hours-pass': {
    description: 'Recorded creative-practice dispenser with a bounded scratch/reveal object, named passes, and a local export ledger.',
    summary: 'The recorded composition pairs a physical printer/ticket focal object with stable controls, three practice directions, and a kept-pass ledger. Materials specify recessed casing, brushed foil, warm perforated paper, and raised rectangular controls; typography records Inter with quiet display and manufacturing labels.',
    composition: ['A large invitation leads to a physical focal object, stable controls, three practice directions, and a continuous saved ledger.'],
    typography: ['Shell-supplied Inter 400/500/600 with quiet display, readable prompts, and small manufacturing labels.'],
    materials: ['Recessed casing, brushed foil, warm perforated paper, and raised rectangular controls are recorded material roles.'],
    useCases: ['Browser-local creative exercises kept and exported as passes.'],
  },
  'draft-antimetal-pages': {
    description: 'Recorded Signalway observability demo with a framed investigation, evidence chapters, and local question feedback.',
    summary: 'The recorded composition centers a question-and-evidence workbench inside editorial answer/diagnose/prevent/fix chapters. Materials specify mist or navy canvases, porcelain/slate panels, fine cool rules, and cobalt/periwinkle actions; typography pairs Georgia/Times display with Inter/system body text.',
    composition: ['A quiet masthead and centered serif/orbit hero lead to one framed investigation, connected-service and prevention chapters, and a review-before-apply chapter.'],
    typography: ['Georgia/Times serif display with italic emphasis and Inter/system body text, as recorded in the package guide.'],
    materials: ['Mist or navy canvases, porcelain or slate panels, fine cool rules, and cobalt or periwinkle actions are recorded surface roles.'],
    useCases: ['Local sample-only observability and evidence-review demonstrations.'],
  },
  'draft-arc-cabinet': {
    description: 'Recorded illustrated study library with a curved five-mount exhibition, searchable collection, and reference-set workbench.',
    summary: 'The recorded layout combines a curved five-mount exhibition with an equivalent index, searchable six-study collection, and reference-set workbench. Materials use a graphite exhibition field, thick reversible mounts, square ruled controls, offset outlines, and cut-paper shadows; typography records fixed Inter.',
    composition: ['A compact masthead and asymmetric display statement lead to the curved exhibition, searchable study collection, reference-set workbench, method, and colophon.'],
    typography: ['Fixed Inter with large compact display type, quiet metadata, and readable long-form study prose.'],
    materials: ['Graphite exhibition field, thick reversible mounts, mounting notches, square ruled controls, offset outlines, dashed feedback, and cut-paper shadows.'],
    useCases: ['Illustrated visual-study libraries and local reference sets.'],
  },
  'draft-attention-index': {
    description: 'Recorded local reading desk linking a question to six design notes, a selected essay, and an ordered reading path.',
    summary: 'The recorded composition places a question input beside a framed index/essay window, then moves through a connected-point interlude, bound-paper essays, and an in-flow reading list. Materials record stone/ivory or carbon/moss surfaces, shallow frames, recessed wells, document-edge tabs, and paper perforations; fixed Inter supports the reading hierarchy.',
    composition: ['A centered task heading and question input lead into one framed reading window, a quiet relationship interlude, bound-paper essays, and an ordered reading list.'],
    typography: ['Fixed Inter with large tight display spacing, a readable essay measure, and subordinate metadata.'],
    materials: ['Stone/ivory or carbon/moss surfaces, shallow frames, fine ledges, recessed wells, document-edge tabs, and paper perforations.'],
    useCases: ['Local essay and design-note reading desks.'],
  },
  'draft-beam-wayfinding': {
    description: 'Recorded optical archive with a bounded mechanical lens, searchable project stories, and a reversible inline reader.',
    summary: 'The recorded composition leads from a centered optic and recovery statement to searchable category-filtered records and a reversible inline reader. Materials distinguish cool pale or near-black fields, opaque panels, brushed silver actions, optical wells, polished rims, and small red apertures; typography records fixed Inter.',
    composition: ['A centered bounded optic and recovery statement lead to searchable archive records, a reversible project reader, explanatory disclosures, and a plain footer.'],
    typography: ['Fixed host/consumer-loaded Inter 400/500/600, independent of appearance.'],
    materials: ['Cool pale or near-black fields, opaque panels, brushed silver actions, optical wells, polished thin rims, and small red active apertures.'],
    useCases: ['Fictional studio project archives and recovery-oriented catalogues.'],
  },
  'draft-bloom-collective': {
    description: 'Recorded cooperative careers page with values plates, role rows, and a local saved shortlist.',
    summary: 'The recorded layout combines an open masthead, seed sculpture, five values plates, working-practice spread, role rows, and paired draft/saved shortlist. Materials use satin plates, pearlescent rims, diagonal glaze, diffuse shadows, recessed wells, and a sunken tab channel; fixed Inter supports the hierarchy.',
    composition: ['An open introduction and seed sculpture lead to values plates, working-practice content, role rows, and a paired draft/saved shortlist.'],
    typography: ['Fixed shell-supplied Inter 400/500/600 with responsive display, readable body, and supporting labels.'],
    materials: ['Satin colored plates, pearlescent rims, diagonal glaze, diffuse shadows, recessed entry wells, glazed footer bands, and a sunken tab channel.'],
    useCases: ['Fictional cooperative careers pages and local shortlist flows.'],
  },
  'draft-brief-current': {
    description: 'Recorded local writing study with a directional contour field, recessed writing well, and editable outline.',
    summary: 'The recorded composition pairs an asymmetric title with a right-weighted writing form, editable output sheet, ruled starting points, and a two-column method section. Materials use pearl/sage or carbon/moss surfaces, fine boundaries, double inset rims, and concave inputs; fixed Inter remains independent of appearance.',
    composition: ['An asymmetric introduction leads to a right-weighted writing well, editable output sheet, three starting-point rows, and a two-column method section.'],
    typography: ['Fixed Inter with a large tight semantic title, readable body and controls, and quiet metadata.'],
    materials: ['Pearl/sage or carbon/moss surfaces, fine boundaries, double inset rims, subdued inner glint, pill actions, and rounded concave inputs.'],
    useCases: ['Local writing studies and editable creative-outline tools.'],
  },
  'draft-cartridge-shelf': {
    description: 'Recorded tactile library of five offline creative activities with a selected-object stage and named plan.',
    summary: 'The recorded layout combines search/time filters, a five-object tray, selected-object instructions, and an ordered plan list. Materials use a soft grey canvas, molded shell corners, recessed label wells, pressed shadows, and restrained coral actions. Fixed Inter carries object labels and interface text.',
    composition: ['A compact introduction and filters lead to a five-object tray, selected-object stage, instructions, and an ordered plan.'],
    typography: ['Fixed Inter, independent of theme; the same inherited family serves object labels and live interface text.'],
    materials: ['Soft grey canvas, molded shell corners, recessed label wells, subtle highlights, pressed shadows, and restrained coral actions.'],
    useCases: ['Offline creative-activity collections and personal plans.'],
  },
  'draft-deepsec-lab': {
    description: 'Recorded sample-only security review desk with a concentric radar, signal categories, and evidence-first notes.',
    summary: 'The recorded composition pairs a left-aligned task headline with a concentric radar, sample-boundary strip, filterable signal list, selected review note, and three-step method. Materials specify light/dark surfaces, fine structural rules, blue signal marks, and a red exception mark; fixed Inter supports review text and aligned data labels.',
    composition: ['A restrained masthead and task headline sit beside a concentric radar, followed by a boundary strip, filterable signal work surface, and three-step method.'],
    typography: ['Fixed Inter with tightly tracked display type, readable review text, and smaller aligned data labels.'],
    materials: ['Light and dark surfaces, fine structural rules, precise blue signal marks, and a restrained red exception mark.'],
    useCases: ['Local sample-only security review and evidence-method demonstrations.'],
  },
  'draft-fieldpass': {
    description: 'Recorded workshop-proof workbench with editable controls, an immediate preview, and a separately saved vector-file proof.',
    summary: 'The recorded composition gives a bordered two-column workbench more space for the outcome stage than the form. Materials specify iris/plum canvases, near-white or raised plum panels, violet/lavender actions, lime print art, square cards, and ruled input bottoms. Typography records Inter and system interface-text fallbacks with a restrained editorial heading.',
    composition: ['A bordered two-column workbench keeps the outcome stage wider than the form and stacks the preview before the form when narrow.'],
    typography: ['Existing Inter and system interface-text fallbacks with a restrained editorial heading and ordinary readable labels.'],
    materials: ['Iris or plum canvases, near-white or raised plum panels, violet/lavender actions, lime print art, square cards, and ruled input bottoms.'],
    useCases: ['Fictional workshop credential proof and local vector-file export workflows.'],
  },
  'draft-factory-control': {
    description: 'Recorded Northstar factory overview with an equipment drawing, zone map, readings, and local signal review.',
    summary: 'The recorded composition pairs a split headline with an equipment drawing, line-map rail, operations overview, readings, selected equipment panel, and shift-log close. Materials specify ivory/porcelain or graphite/charcoal planes, instrument recesses, precision corners, orange and purple context, and ruled status labels; fixed Inter includes tabular numeric settings.',
    composition: ['A small masthead and split headline lead to an equipment drawing, line-map rail, readings, selected equipment panel, signals, and shift-log close.'],
    typography: ['Fixed Inter with tabular numeric settings for instrument and summary values.'],
    materials: ['Ivory/porcelain or graphite/charcoal planes, instrument recesses, precision corners, ruled headers, and orange/purple context.'],
    useCases: ['Illustrative local equipment overviews and sample signal review.'],
  },
  'draft-dayframe': {
    description: 'Recorded quiet reading room with a day/evening shade, shelf index, three essays, and reversible paragraph markers.',
    summary: 'The recorded layout centers a focal sash window between a masthead, declarative headline, shelf index, reading spread, and quiet afterword. Materials specify warm plaster and mineral daylight by day, then graphite room, paper text, and dim brass by evening. Moulded casing and shallow insets frame both scenes; fixed Inter supports a 64-character reading measure.',
    composition: ['A masthead and focal sash window lead to a declarative headline, shelf index, reading spread, and quiet afterword.'],
    typography: ['Fixed Inter with tightly tracked display type, a 64-character reading measure, generous leading, and small labels.'],
    materials: ['Warm plaster, mineral daylight, moulded casing, graphite room, paper text, dim brass, broad bevels, sills, and shallow insets.'],
    useCases: ['Local reading rooms and reversible paragraph-marker flows.'],
  },
  'draft-afterimage': {
    description: 'Recorded graphic concept-study portfolio with three original studies, selectable notes, and optional controlled motion.',
    summary: 'An editorial studio statement introduces the page. A staggered monitor scene sits beside stable power and motion controls. Study selectors lead to a detailed note, method list, and colophon. Materials use warm grey metal bevels, recessed dark or cream surfaces, orange rectangular switches, and printed labels. Fixed Inter carries the readable interface.',
    composition: ['An editorial opening leads to a physical monitor stage, stable transport, three direct study selectors, a selected-study note, method list, and oversized colophon.'],
    typography: ['Inherited fixed Inter with a large editorial title, screen-scaled artwork captions, and stable readable prose outside the decorative image.'],
    materials: ['Warm grey metallic bevels, recessed dark or cream surfaces, orange rectangular switches, and printed labels.'],
    useCases: ['Original graphic concept collections with optional motion and readable study notes.'],
  },
  'draft-attic-atlas': {
    description: 'Recorded isometric-room portfolio with a five-position index, project notes, and an independent studio statement.',
    summary: 'From a compact editorial masthead, the page opens onto an interactive isometric room and five-position index. Project notes and a studio statement follow. Materials use warm paper, graphite rules, muted pastel room accents, geometric labels, and outlined furniture; inherited Inter remains independent of the theme.',
    composition: ['A compact masthead leads directly to an interactive isometric room and five-position index, then project notes and a studio statement.'],
    typography: ['Inherited Inter is the fixed comparison face; a local system Georgia italic has a separate display-headline role, with fluid wrapping headings and controls.'],
    materials: ['Warm paper surfaces, graphite rules, muted pastel room accents, geometric labels, outlined furniture, and charcoal dark-mode surfaces.'],
    useCases: ['Interactive room-index portfolios and small studio project notes.'],
  },
  'draft-ember-relay': {
    description: 'Recorded cinematic local commerce study with three illustrated objects, an editable basket, and a checkout sketch.',
    summary: 'A horizon-lit headline and local-state ticket open the page. A three-step explanation and route drawing lead to illustrated products and an editable basket. A named-sketch form, prepared text, disclosures, and horizon close complete the study. Materials use slate enclosures, shallow bevels, warm emission, inset fields, segmented tabs, and thin panel divisions. Fixed Inter supports labels, descriptions, and dollar values.',
    composition: ['A compact masthead and horizon-led opening lead through a route explanation, illustrated collection, editable basket, named sketch, disclosures, and a large close.'],
    typography: ['Fixed installed Inter with fluid display sizes, quiet supporting text, clear field labels, tabular dollar values, and complete product descriptions.'],
    materials: ['Slate enclosures, shallow beveled top seams, warm emission, resolved corners, inset fields, segmented rectangular tabs, and thin panel divisions.'],
    useCases: ['Local commerce interaction studies with editable basket and prepared-text flows.'],
  },
  'draft-evening-glass': {
    description: 'Recorded evening invitation page with event details, a local attendance draft, prepared response, and scope FAQ.',
    summary: 'A centered glass invitation sits beside event details and an attendance form. The prepared response appears separately, followed by a native FAQ and footer. Materials use saturated blue glass planes, polished rims, elliptical capsules, recessed field wells, and light selected faces. Fixed Inter is used without a copied reference font.',
    composition: ['A masthead and centered invitation lead to event details, an attendance form, a separate prepared response, a native FAQ, and footer.'],
    typography: ['Fixed Inter 400/500/600 with no copied or imported reference font.'],
    materials: ['Saturated blue glass planes, polished rims, elliptical capsules, recessed field wells, and light selected faces.'],
    useCases: ['Fictional invitation-response studies with local form and recovery states.'],
  },
  'draft-facet-room': {
    description: 'Recorded material-study room with three finishes, interlocking panes, and a local vector sample task.',
    summary: 'The page opens with a low header and three-line statement facing four interlocking panes. Next are an introduction, three numbered finish studies, and a vector sample studio. A kept-sample rail, disclosures, and task return close the page. Materials use blue-black or mineral-grey planes, cool lilac spectral rims, inset highlights, opaque controls, and bounded shadows. Fixed Inter stays independent of material and mode.',
    composition: ['A low header and three-line statement lead into interlocking panes, finish studies, a numbered sample studio, kept sample, disclosures, and return path.'],
    typography: ['Fixed inherited Inter with system fallbacks, tight regular display, deliberate line breaks, sentence-case labels, and a separate Arial or sans-serif vector export fallback.'],
    materials: ['Quiet blue-black or mineral-grey planes, cool lilac double rims, fine inset highlights, opaque controls, and bounded shallow shadows.'],
    useCases: ['Local material explorations with bounded vector samples and explanatory notes.'],
  },
  'draft-fieldbreak': {
    description: 'Recorded daily-closeout tool with three prompts, a detached saved note, text export, and optional lights-out illustration.',
    summary: 'The recorded page pairs a modest masthead and oversized landscape/computer with a numbered three-prompt editor, saved card, ritual explanation, native FAQs, optional ending, and footer. Materials use warm ivory plastic and green ink in light mode, then a deep green shell in dark mode. Recessed fields, pressed buttons, boxed tabs, and square controls complete the set. Independent Inter carries the page.',
    composition: ['A modest masthead and landscape opening lead to a three-prompt editor, saved card, ritual explanation, native FAQs, optional ending, and footer.'],
    typography: ['Independent Inter 400/500/600 supplied by the preview/export shell, with a strong short display, numbered prompts, and normal-flow prose.'],
    materials: ['Warm ivory plastic, green ink, square recessed fields, bevels, deep green dark shell, pressed buttons, boxed tabs, and square native controls.'],
    useCases: ['Browser-local daily reflection and text-export exercises.'],
  },
  'draft-flow-room': {
    description: 'Recorded visual-practice gallery with six vector studies, complete readers, a local reading list, and bounded arrangement board.',
    summary: 'A quiet masthead and proposition lead to view and search controls. Focus, Grid, and Arrange views present the gallery. The page also includes a selected-study summary, previous/next reader, text index, reading-list recovery/export, practice statement, footer, and native readers. Materials use warm-neutral or charcoal-green gallery grounds, white fields, registration corners, flat ruled controls, underline tabs, and open input baselines. Inherited Inter remains independent.',
    composition: ['A quiet introduction leads to a searchable multi-view study gallery, selected reader, text index, reading-list flow, practice statement, and footer.'],
    typography: ['Independent Inter 400/500/600 with display, section, metadata, and readable prose scales; no page font imports.'],
    materials: ['Warm-neutral or charcoal-green gallery grounds, white fields, registration corners, flat square frames, underline tabs, and open input baselines.'],
    useCases: ['Local visual-study archives with searchable readers and temporary reading lists.'],
  },
  'draft-folio-depth': {
    description: 'Recorded perspective exhibition portfolio with an indexed study wall, practice note, and local appointment sheet.',
    summary: 'The page opens with a quiet header and centered introduction onto a perspective exhibition wall. One study faces forward while neighbors angle away. Transport and a direct index sit below. A two-column rationale, practice section, local appointment sheet, and sparse footer follow. Materials use pale grey-green or charcoal walls with near-white or slate frames. Fine borders, restrained shadows, and a cobalt or softened blue action complete the surfaces. Fixed Inter remains independent.',
    composition: ['A centered introduction leads to a perspective exhibition wall, transport and index, two-column rationale, practice section, local appointment sheet, and footer.'],
    typography: ['Fixed inherited Inter with large display headings and quieter labels; font choice remains independent from material and palette.'],
    materials: ['Pale grey-green wall, warm near-white frames, charcoal text, fine borders, cobalt action, or charcoal wall with slate frames and softened blue actions.'],
    useCases: ['Fictional design-practice portfolios with indexed exhibitions and local appointment drafts.'],
  },
  'draft-folio-pass': {
    description: 'Recorded project-route portfolio with three concept studies, a labelled case reader, and a compact practice timeline.',
    summary: 'The masthead pairs an invitation with a detachable project pass and reader. A three-study index leads to a case reader with previous, next, and return controls. A practice timeline closes the page. Materials include perforated cardstock and notched ticket stubs. Dashed rules, tabular identifiers, offset print shadows, stamp-like controls, and a recessed hardware reader complete the surface. Fixed Inter carries the hierarchy.',
    composition: ['A split editorial opening leads to a three-study index, labelled case reader with stable navigation, and compact practice timeline.'],
    typography: ['Fixed Inter with regular and medium weights, compact route labels, tabular numerals, and project headlines kept separate from personal machine-readable data.'],
    materials: ['Perforated cardstock, notched ticket stubs, dashed ink rules, tabular identifiers, offset print shadows, stamp-like controls, and a recessed reader display.'],
    useCases: ['Portfolio case-study readers organized as local project routes.'],
  },
  'draft-frostline': {
    description: 'Recorded local card-control laboratory with editable purchase and cap tests, immutable comparison, and export.',
    summary: 'The page opens with a masthead, statement, and frosted-card stage. A purchase and spending-limit work area sits beside immutable activity comparison and export. Ordered rules, boundaries, and footer complete the page. Materials use a lavender frost illustration in a charcoal stage with a dotted floor. Opaque plates, inset fields, capsule controls, fine rims, and bounded shadows define the surface. Fixed Inter supplies the labels.',
    composition: ['A masthead and left statement lead to a frosted-card stage, purchase and spending-limit work area, immutable comparison, export, model rules, boundaries, and footer.'],
    typography: ['Fixed shell-supplied Inter 400/500/600 with a responsive headline and readable normal-case supporting labels.'],
    materials: ['Lavender frost illustration, charcoal rounded stage, dotted floor, opaque plates, inset fields, capsule controls, fine rims, and bounded shadows.'],
    useCases: ['Fictional card-rule demonstrations where inputs and immutable results can be compared locally.'],
  },
  'draft-gatherform': {
    description: 'Recorded visual notebook with twelve graphic observations, a light-table arrangement, named collection, and saved sheet.',
    summary: 'The page places an editorial introduction above a light table, fixed arrangement dock, and twelve slide mounts. A collection editor, checklist, saved contact sheet, download, and fictional-notebook note follow. Materials use sage-grey substrate, warm white mounts, registration tabs, weighted edges, paper-stack offsets, recessed wells, and inverted captions. Fixed Inter remains independent of the theme.',
    composition: ['A broad introduction leads to a twelve-study light table, arrangement dock, collection editor, checklist, saved contact sheet, download, and closing explanation.'],
    typography: ['Fixed Inter with regular headings, bounded display tracking, readable 1–1.125rem copy, and literal labels without tracked small caps.'],
    materials: ['Sage-grey substrate, warm white slide mounts, rectangular registration tabs, weighted edges, paper-stack offsets, recessed wells, and inverted captions.'],
    useCases: ['Local visual collections that can be arranged, named, saved, and exported as a sheet.'],
  },
  'draft-ghost-ticket': {
    description: 'Recorded quiet-hour invitation desk with a die-cut ticket, activity choice, local sample code, and recovery path.',
    summary: 'The composition pairs a die-cut paper pass and ambient field with a short invitation form. The chosen activity produces a three-step plan, followed by scope and recovery questions. The created result replaces the form in place, while narrow layouts keep the object before the task. Materials use matte paper, crescent relief, sage light, ticket notches, perforations, physical button ledge, and separately tuned cream/mint or forest surfaces; fixed Inter remains independent.',
    composition: ['An invitation desk places the paper pass beside a form, followed by an activity-derived plan, disclosures, and an in-place created result.'],
    typography: ['Existing fixed Inter 400/500/600 with regular display, sentence-case labels, bounded prose, readable sample codes, and no source-specific face inference.'],
    materials: ['Matte cushioned paper, crescent relief, sage ambient light, ticket notches, dashed perforations, physical button ledge, and cream/mint or forest surfaces.'],
    useCases: ['Local invitation studies with activity selection, sample codes, and clipboard recovery.'],
  },
  'draft-libraries-dev': {
    description: 'Recorded component observatory with four searchable specimens, editable material controls, and a downloadable starter.',
    summary: 'A quiet masthead and layered construction plates lead to a searchable four-specimen collection, field-note disclosures, and an oversized footer. Materials use porcelain or near-black plates with lavender wells. Hairline seams, inset mechanisms, shallow shells, tab trays, metal-like switches, and restrained edge light shape the surfaces. Fixed Inter remains independent of appearance.',
    composition: ['A layered opening leads to a searchable four-specimen collection, editable material exploration, field notes, and a compact footer.'],
    typography: ['Fixed Inter with compact medium display, tight tracking, bounded fluid sizes, readable body copy, and small specimen labels.'],
    materials: ['Porcelain or near-black plates, smoky lavender wells, hairline seams, inset mechanisms, shallow shells, tab trays, metal-like switches, and controlled edge light.'],
    useCases: ['Local component catalogues for examining material and interaction choices.'],
  },
  'draft-morphic-wayfinding': {
    description: 'Recorded Wayline recovery page with six local guides, search, no-result recovery, shareable guide links, and an inline reader.',
    summary: 'A compact wordmark and index anchor accompany an original error illustration and recovery statement. Search, query routes, a ruled guide index, inline reader, help disclosures, and footer follow. Materials use pale mineral or graphite-green surfaces, contour lines, rounded panels, capsule actions, dashed inactive states, and named error borders. Inter remains independent of theme.',
    composition: ['A recovery illustration and search task lead to query routes, a numbered guide index, an inline reader, help disclosures, and footer.'],
    typography: ['Inter 400/500/600 with bounded recovery, index, reader, guide, and metadata scales; decorative numeral art is custom geometry rather than a font asset.'],
    materials: ['Pale mineral stock or graphite-green substrate, contour lines, rounded panels, capsule actions, dashed inactive states, and named error borders.'],
    useCases: ['Local guide libraries with searchable recovery pages and reversible reading.'],
  },
  'draft-mason-index': {
    description: 'Recorded Small practice index with six project notes, a local reading list, and an Outside landscape view.',
    summary: 'A broad rounded paper sheet holds view and appearance controls. A modest introduction leads to Now/Next/Past rows, a margin note, reading list, and closing note. An Outside state replaces the index with a drawing, caption, thumbnails, and previous/next controls. Native dialogs hold complete notes. Materials use warm paper, sage surround, graphite-green ink, fine rules, borderless folio modules, underlined actions, and thin progress tracks. Fixed Inter preserves the hierarchy.',
    composition: ['A paper index leads to project rows, a local reading list, closing note, or an Outside drawing with caption, thumbnails, and previous/next controls.'],
    typography: ['Fixed Inter 400/500/600 with readable body, compact index rows, small metadata, tabular numeric summaries, and wrapping dates under enlarged text.'],
    materials: ['Warm paper, sage surround, graphite-green ink, fine rules, borderless folio modules, underlined actions, line-only fields, and selected underlines.'],
    useCases: ['Fictional personal indexes with local project notes, reading lists, and landscape studies.'],
  },
  'draft-open-drawing': {
    description: 'Recorded Openform type study with a continuous blue drawing plane, editable type canvas, and browser-local launch note.',
    summary: 'The page frames a selected-word proposition and local note capsule inside a rounded shell. Translucent display type, editable type artboard, and control rail follow. An about section, native questions, and conditional saved-note recovery complete the page. Materials use pale ice or navy surrounds, blue rims and fields, translucent panes, inset wells, capsule controls, warm focus rings, and separately tuned ink. Inter remains the working face.',
    composition: ['A rounded instrument frame leads from a selected-word proposition to a type artboard and control rail, about split, questions, and local note recovery.'],
    typography: ['Inter 400/500/600 with tightly tracked display, white or pale body text, measured labels, and no copied reference face.'],
    materials: ['Pale ice or navy surrounds, cyan or subdued blue rims, bright or indigo fields, translucent panes, inset wells, capsule controls, and warm focus rings.'],
    useCases: ['Browser-local type studies with editable words and a non-sent launch reminder.'],
  },
  'draft-pixel-passage': {
    description: 'Recorded interface-practice reading site with three original studies, searchable work index, and complete case readers.',
    summary: 'The page pairs a compact wordmark and native destinations with an about statement, stepped-sheet plate, method, searchable work index, and three image/text rows. Case readers contain a brief, decision, trade-off, outcome, and next-reading links. Materials use warm stock, olive ink, clay or lime actions, stepped raster apertures, recessed dashed wells, segmented rails, and framed active states. Inter remains independent of material.',
    composition: ['An about opening leads to a searchable three-study work index and case readers, with a ruled footer and alternate destination.'],
    typography: ['Inter 400/500/600 with bounded display, lead, body, metadata, and reader measures; text wraps independently from vector artwork.'],
    materials: ['Warm or deep olive stock, olive or pale ink, clay or lime actions, stepped raster apertures, recessed dashed wells, segmented rails, and framed active states.'],
    useCases: ['Local interface-practice portfolios with searchable case readers and honest study boundaries.'],
  },
  'draft-silicon-notes': {
    description: 'Recorded reading journal with four complete notes, filterable rows, inline reader, and temporary reading list.',
    summary: 'The recorded layout uses a narrow editorial column with masthead, opening, reading rows, saved reading list, journal rationale, lenses, and colophon. Opening a note adds a second reader column. Narrow layouts preserve the reading sequence. Materials use near-white or graphite-green stock, hairline separators, underlined text actions, bottom-rule inputs, thin progress, square checks, and no shadow-heavy panels; fixed Inter remains independent.',
    composition: ['A narrow journal column leads to filterable reading rows, a temporary reading list, an inline reader, editorial lenses, and colophon.'],
    typography: ['Fixed Inter 400/500/600 with a small reading scale, a restrained reader heading, comfortable leading, and tabular counts and reading times.'],
    materials: ['Near-white or graphite-green stock, hairline separators, underlined actions, bottom-rule inputs, thin progress, square checks, and restrained pastel marks.'],
    useCases: ['Fictional local reading journals with filtered notes and temporary reading lists.'],
  },
  'draft-signal-school': {
    description: 'Recorded Signal School practice room with six short lessons, a tabbed lesson console, and a local practice log.',
    summary: 'The page combines a ruled masthead, section navigation, and large statement with a layered console instrument. A learning strip, three path cards, progress rail, tabbed lesson console, practice log, field notes, and return section follow. Materials use smoked-metal plates, channels, pressed lips, recessed wells, framed tabs, rectangular status bars, and six-segment progress marks. Fixed Inter and system fallbacks remain independent.',
    composition: ['A ruled masthead leads to a console instrument, learning sequence, path cards, progress rail, lesson console, practice log, field notes, and return.'],
    typography: ['Fixed Inter with regular tracked display, deliberate line breaks, live wrapping body and labels, and tabular numbers where comparison matters.'],
    materials: ['Smoked-metal rectangular plates, fine channels, pressed lower lips, recessed wells, framed tabs, status bars, and segmented progress marks.'],
    useCases: ['Fictional practice rooms teaching small interface-observation lessons locally.'],
  },
  'draft-prism-meadow': {
    description: 'Recorded optical-study collection with six vector studies, a named arrangement, saved result, and standalone export.',
    summary: 'The page balances a wide title and arrangement anchor against six circular studies. A stable inspection rail, ordered editor, and live artwork preview follow. The saved-result section appears after an explicit save. Materials use near-white or forest-black planes, lens wells, multicolor rims, asymmetric panels, refractive rings, and high-contrast capsule actions. Fixed Inter and system fallbacks do not change with mode or study.',
    composition: ['An editorial opening leads to six optical studies, an inspection rail, ordered arrangement editor, live preview, and explicit saved result.'],
    typography: ['Fixed inherited Inter with UI and system fallbacks, tight display text, familiar control labels, and no font change with mode or artwork.'],
    materials: ['Near-white or forest-black planes, inset lens wells, multicolor edge rims, asymmetric two-corner panels, refractive rings, and forest or porcelain actions.'],
    useCases: ['Local optical-vector collections with named arrangements, saved snapshots, and static export.'],
  },
  'draft-stamp-room': {
    description: 'Recorded Postmark Room paper-study archive with six movable stamps, field notes, and a selected-note modal.',
    summary: 'The recorded page places a quiet masthead and ruled-paper illustration above a six-stamp collection with arrange, shuffle, and ink controls. Material notes, an endnote, footer, and native selected-note modal follow. Materials use warm paper or charcoal surfaces, ivory or olive inserts, fine rules, muted stamp inks, squared controls, and offset paper shadows. Fixed Inter supports the body; Georgia italic appears only in the closing editorial line.',
    composition: ['A paper illustration leads to a six-stamp collection, arrangement and ink controls, material notes, endnote, footer, and selected-note modal.'],
    typography: ['Fixed Inter for body, headings, and controls, with Georgia italic limited to the closing editorial line; typography stays independent of theme selection.'],
    materials: ['Warm paper or charcoal canvas, ivory or olive inserts, fine graphite rules, muted stamp inks, squared controls, and restrained paper shadows.'],
    useCases: ['Fictional paper-study archives with movable collections and readable field notes.'],
  },
  'draft-contour-index': {
    description: 'Recorded Fieldline wayfinding studio with three illustrative case studies, local project note, and contour landscape.',
    summary: 'A restrained masthead and asymmetric proposition/action introduce a continuous contour landscape. Three study-reader pairs, a three-step approach, a local project-note form, footer columns, panorama, and colophon follow. Materials use warm-neutral or charcoal-green paper, fine olive-grey rules, flat fields, muted study colors, square controls, and framed selected tabs. Independent Inter stays in the host shell.',
    composition: ['An asymmetric studio opening leads to a contour landscape, three study-reader pairs, approach steps, project-note form, footer columns, panorama, and colophon.'],
    typography: ['Independent Inter 400/500/600 with large display, readable prose, and small metadata; the page itself imports no font.'],
    materials: ['Warm-neutral or charcoal-green paper, charcoal or warm pale ink, olive-grey rules, flat study fields, square controls, and framed selected tabs.'],
    useCases: ['Fictional wayfinding portfolios with illustrative readers and visit-only project notes.'],
  },
  'draft-method-shelf': {
    description: 'Recorded interface-craft workshop with four lessons, controllable demonstrations, instruction reader, and portable study.',
    summary: 'The page places a large proposition beside an experiment plate and offset four-method index. A complete instruction reader, construction recipe, note workbench, study index, closing question, and local-scope footer follow. Materials use flat study sheets, offset depth, punched register holes, inset frames, file-tab selection, deep-green dark surfaces, and mint ink. Fixed Inter supports labels and tabular percentages.',
    composition: ['A typographic opening leads to an experiment plate, four-method index, instruction reader, construction recipe, note workbench, study index, and footer.'],
    typography: ['Independent Inter 400/500/600 with restrained display, readable lesson text, plain labels, and tabular percentage values.'],
    materials: ['Flat opaque study sheets, hard offset depth, punched register holes, inset frames, file-tab selection, deep-green surfaces, and mint ink.'],
    useCases: ['Local interface-craft lessons with controllable examples and downloadable notes.'],
  },
  'draft-folio-sheets': {
    description: 'Recorded flat portfolio of three self-initiated studies with readable case notes and bounded sheet comparison.',
    summary: 'A sparse masthead and editorial promise lead to three full-width study sheets with index and year baselines. Paired boards, native disclosures, comparison states, colophon, and ruled footer follow. Materials use warm paper or charcoal, fine rules, green/lavender/clay inks, flat square controls, inset states, proofing baselines, and paper index tabs. Fixed Inter is explicitly loaded in the preview.',
    composition: ['A sparse introduction leads to three full-width study sheets, paired boards, comparison states, disclosures, colophon, and ruled footer.'],
    typography: ['Fixed independent Inter 400/500/600 with large display, project headings, readable body, and compact metadata; no font chooser is added.'],
    materials: ['Warm white or charcoal paper, graphite or chalk text, fine rules, muted project inks, flat square controls, proofing baselines, and paper index tabs.'],
    useCases: ['Self-initiated portfolio studies with readable case notes and temporary sheet comparison.'],
  },
};

const GENERIC_REACT_DETAIL = /Complete React page, matching component materials and runnable previews\.?$/i;
const INCOMPLETE_DESCRIPTION = 'Entry-specific design details are not yet published for this catalog entry. Inspect the retained source before adapting it.';
const INCOMPLETE_SUMMARY = 'Distinguishing composition, typography, and material notes are not yet published for this entry.';

const paletteRecords: Record<string, Palette> = palettes;
const resourceByKey = new Map(resources.entries.map(entry => [`${entry.kind}/${entry.id}`, entry]));

function retainedRecord(entry: Resource, kind: ThemeRecord['kind'], palette?: Palette, id = entry.id): ThemeRecord {
  const tokens = palette?.modes[palette.scheme as 'light' | 'dark'].tokens;
  const registry = entry.kind === 'registry';
  const sourceNotes = sourceBackedDesignNotes[id];
  const hasGenericReactDetail = GENERIC_REACT_DETAIL.test(entry.description);
  const sourceHref = registry ? `/registry/${id}/all.json` : '/resources?' + new URLSearchParams({ resource: entry.id, 'resource-kind': entry.kind }).toString();
  const designGuideHref = registry ? `/api/design-systems/${id}/design.md` : undefined;
  const family = palette ? families.find(family => family.representative === id || family.variants.includes(id)) : undefined;
  return {
    id,
    title: palette?.title ?? entry.name,
    description: sourceNotes?.description ?? (hasGenericReactDetail ? INCOMPLETE_DESCRIPTION : entry.description),
    kind,
    category: palette?.category ?? (kind === 'website' ? 'Website themes' : entry.category),
    resourceKind: entry.kind,
    sourceUri: palette?.sourceUri ?? (registry ? `design://systems/${id}/design.md` : `design://artulo/${entry.kind}/${entry.id}`),
    sourceHref,
    ...(designGuideHref ? { designGuideHref } : {}),
    previewHref: palette?.sourcePreviewUrl ?? (entry.preview ? sourceHref + '&view=preview' : undefined),
    fileCount: entry.fileCount,
    entrypoint: registry ? 'all.json' : entry.entrypoint,
    design: {
      summary: sourceNotes?.summary ?? (hasGenericReactDetail ? INCOMPLETE_SUMMARY : entry.purpose),
      composition: sourceNotes?.composition ?? (family ? [`Retained ${family.title} family: ${family.description}`] : []),
      typography: sourceNotes?.typography ?? (tokens ? [tokens['--font-display'], tokens['--font-sans'], tokens['--font-mono']].filter((font, index, fonts): font is string => Boolean(font) && fonts.indexOf(font) === index) : []),
      palette: tokens ? ['--background', '--foreground', '--primary', '--card'].map(name => ({ name: name.replace(/^--/, ''), value: tokens[name] })).filter(color => Boolean(color.value)) : [],
      materials: sourceNotes?.materials ?? (tokens?.['--radius'] ? [`The retained ${palette!.scheme} palette declares a ${tokens['--radius']} base corner radius.`] : []),
      useCases: sourceNotes?.useCases ?? family?.useCases ?? [],
      adaptation: family ? [family.tradeoff] : [],
    },
    provenance: {
      license: entry.license,
      note: 'This is a retained catalog entry. Its listed package license does not establish rights to third-party fonts, imagery, reference media or trademarks. Read the original notices before reusing individual assets. A replacement original website and its review evidence are still being prepared.',
      references: registry ? [
        { label: 'Retained registry index', href: sourceHref },
        { label: 'Retained CSS and tokens', href: `/registry/${id}/globals.json` },
        { label: 'Retained button source', href: `/registry/${id}/button.json` },
        { label: 'Retained design guide', href: designGuideHref! },
      ] : [{ label: 'Retained source and notices', href: sourceHref }],
    },
    implementation: { status: 'pending', adapterAvailable: false, rendered: false, screenshots: [] },
  };
}

export function getRetainedThemes(): ThemeRecord[] {
  const records = resources.entries
    .filter(entry => entry.category === 'Website themes' || entry.category === 'Draft website themes')
    .map(entry => retainedRecord(entry, 'website'));

  for (const [id, palette] of Object.entries(paletteRecords)) {
    const sourceKey = palette.sourceUri?.replace('design://artulo/', '');
    const entry = resourceByKey.get(sourceKey ?? `design-systems/${id}`);
    const family = families.find(family => family.representative === id || family.variants.includes(id));
    const description = family?.description ?? `${palette.title} retains its ${palette.scheme} source palette, typography and component geometry.`;
    records.push(retainedRecord(entry ?? {
      id, name: palette.title, description, purpose: description, category: palette.category ?? 'Component systems',
      kind: 'registry', license: palette.license ?? 'See source notices', entrypoint: 'DESIGN.md',
    }, 'system', palette, id));
  }

  if (new Set(records.map(theme => theme.id)).size !== records.length) throw new Error('Theme catalog contains duplicate stable identities.');
  return records.sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}
