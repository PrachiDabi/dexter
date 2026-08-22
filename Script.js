const ImageFiles = [
  "Images/DexterNavy.png",
  "Images/DexterCloser.png",
  "Images/DexterBlue.png",
  "Images/DexterTeal.png",
  "Images/DexterLavender.png",
  "Images/BoxClosed.png",
  "Images/BoxOpen.png",
  "Images/PartsFloat.png",
  "Images/ChildWatching.png",
  "Images/PlaygroundEmpty.png",
  "Images/PlaygroundDexter.png",
  "Images/PlaygroundObjects.png",
  "Images/PlaygroundCream.png",
  "Images/PlaygroundColors.png",
  "Images/HardwareExplode.png",
  "Images/ChildTablet.png",
  "Images/ParentDesk.png",
  "Images/Classroom.png",
  "Images/Ecosystem.png",
];

const Loader = document.getElementById("Loader");
const LoaderFill = document.getElementById("LoaderFill");
const LoaderHint = document.getElementById("LoaderHint");
const ProgressBar = document.getElementById("ProgressBar");
const Scrim = document.getElementById("Scrim");
const GlowOrange = document.getElementById("GlowOrange");
const GlowBlue = document.getElementById("GlowBlue");
const ScrollHint = document.getElementById("ScrollHint");
const JourneyTrack = document.getElementById("JourneyTrack");
const LayerList = document.getElementById("LayerList");
const Dots = document.getElementById("Dots");
const CtaForm = document.getElementById("CtaForm");
const CtaThanks = document.getElementById("CtaThanks");

const Chapters = Array.from(document.querySelectorAll(".Chapter"));
const SceneLayers = Array.from(document.querySelectorAll(".SceneLayer"));
const ReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let MouseX = 0;
let MouseY = 0;
let HintHidden = false;

function ApplyImagePositions() {
  const Mobile = window.matchMedia("(max-width: 760px)").matches;
  SceneLayers.forEach((Layer) => {
    const Img = Layer.querySelector("img");
    if (!Img) {
      return;
    }
    Img.style.objectPosition = Mobile
      ? "center center"
      : Layer.dataset.pos || "center";
  });
}

ApplyImagePositions();

function Clamp(Value, Min, Max) {
  return Math.min(Max, Math.max(Min, Value));
}

function MapRange(Value, InMin, InMax, OutMin, OutMax) {
  if (InMax === InMin) {
    return OutMin;
  }
  return OutMin + ((Value - InMin) / (InMax - InMin)) * (OutMax - OutMin);
}

function PreloadImages() {
  let Loaded = 0;
  const Total = ImageFiles.length;

  return Promise.all(
    ImageFiles.map(
      (Src) =>
        new Promise((Resolve) => {
          const Img = new Image();
          const Done = () => {
            Loaded += 1;
            LoaderFill.style.width = `${(Loaded / Total) * 100}%`;
            Resolve();
          };
          Img.onload = Done;
          Img.onerror = Done;
          Img.src = Src;
        })
    )
  );
}

function BuildDots() {
  Chapters.forEach((Chapter) => {
    const Button = document.createElement("button");
    Button.type = "button";
    Button.title = Chapter.dataset.label || Chapter.id;
    Button.setAttribute("aria-label", Button.title);
    Button.addEventListener("click", () => {
      Chapter.scrollIntoView({ behavior: ReduceMotion ? "auto" : "smooth", block: "start" });
      RequestUpdate();
    });
    Dots.appendChild(Button);
  });
}

function ChapterProgress(Chapter) {
  const Rect = Chapter.getBoundingClientRect();
  const View = window.innerHeight;
  const Span = Math.max(Rect.height - View, 1);
  return Clamp(-Rect.top / Span, 0, 1);
}

function ChapterVisibility(Chapter) {
  const Rect = Chapter.getBoundingClientRect();
  const View = window.innerHeight;
  const Visible = Math.min(Rect.bottom, View) - Math.max(Rect.top, 0);
  return Clamp(Visible / View, 0, 1);
}

function ActiveSceneName(Chapter, Local) {
  const Split = Number(Chapter.dataset.sceneSplit);
  const SplitB = Number(Chapter.dataset.sceneSplitB);
  if (Chapter.dataset.sceneC && Number.isFinite(SplitB) && Local >= SplitB) {
    return Chapter.dataset.sceneC;
  }
  if (Chapter.dataset.sceneB && Number.isFinite(Split) && Local >= Split) {
    return Chapter.dataset.sceneB;
  }
  return Chapter.dataset.scene;
}

function UpdateBeats(Chapter, Local) {
  Chapter.querySelectorAll(".Beat").forEach((Beat) => {
    const From = Number(Beat.dataset.from ?? 0);
    const To = Number(Beat.dataset.to ?? 1);
    const Inside = Local >= From && Local <= To;
    Beat.classList.toggle("IsIn", Inside);
    Beat.classList.toggle("IsOut", !Inside && Local > To);
  });
}

function UpdateHardware(Local) {
  const Items = Array.from(LayerList.querySelectorAll("li"));
  const Index = Clamp(Math.floor(Local * Items.length), 0, Items.length - 1);
  Items.forEach((Item, I) => {
    Item.classList.toggle("IsOn", I === Index || Local > 0.82);
  });
}

function UpdateJourney(Local) {
  const MaxShift = JourneyTrack.scrollWidth - window.innerWidth + 80;
  const Shift = MapRange(Local, 0.05, 0.95, 0, Math.max(MaxShift, 0));
  JourneyTrack.style.transform = `translate3d(${-Shift}px, 0, 0)`;
}

function UpdateScenes(OpacityByScene, ActiveChapter, Local) {
  const Zoom = ActiveChapter?.dataset.zoom === "1";

  SceneLayers.forEach((Layer) => {
    const Name = Layer.dataset.scene;
    const Amount = OpacityByScene[Name] || 0;
    Layer.style.opacity = String(Amount);

    const Img = Layer.querySelector("img");
    if (!Img || Amount < 0.02) {
      return;
    }

    const Mobile = window.matchMedia("(max-width: 760px)").matches;
    if (Mobile) {
      Img.style.transform = "none";
      return;
    }

    const Ken = MapRange(Local, 0, 1, 1.06, 1.02);
    const ExtraZoom = Zoom && Name.startsWith("Dexter") ? MapRange(Local, 0, 1, 1, 1.1) : 1;
    const IsArrival = ActiveChapter.id === "Arrival" && Name.startsWith("Dexter");
    const Rotate = IsArrival ? MapRange(Local, 0, 1, 3, 0) : 0;
    const Lift = IsArrival ? MapRange(Local, 0, 1, 12, 0) : 0;

    Img.style.transform = `translate3d(${MouseX * 10}px, ${MouseY * 6 + Lift}px, 0) scale(${Ken * ExtraZoom}) rotate(${Rotate}deg)`;
  });
}

function UpdateStory() {
  const Doc = document.documentElement;
  const MaxScroll = Doc.scrollHeight - window.innerHeight;
  const PageProgress = MaxScroll > 0 ? window.scrollY / MaxScroll : 0;

  ProgressBar.style.width = `${PageProgress * 100}%`;

  if (!HintHidden && window.scrollY > 40) {
    ScrollHint.classList.add("IsHidden");
    HintHidden = true;
  }

  const OpacityByScene = {};
  let Active = Chapters[0];
  let BestVis = -1;

  Chapters.forEach((Chapter, Index) => {
    const Local = ChapterProgress(Chapter);
    const Vis = ChapterVisibility(Chapter);
    const SceneName = ActiveSceneName(Chapter, Local);

    OpacityByScene[SceneName] = Math.max(OpacityByScene[SceneName] || 0, Vis);

    const Copy = Chapter.querySelector(".Copy");
    if (Copy) {
      Copy.style.opacity = String(Clamp(MapRange(Vis, 0.28, 0.62, 0, 1), 0, 1));
    }

    UpdateBeats(Chapter, Local);

    if (Chapter.id === "Hardware") {
      UpdateHardware(Local);
    }
    if (Chapter.id === "Journey") {
      UpdateJourney(Local);
    }

    const Button = Dots.children[Index];
    if (Button) {
      Button.classList.toggle("IsActive", Vis >= 0.5);
    }

    if (Vis > BestVis) {
      BestVis = Vis;
      Active = Chapter;
    }
  });

  const Local = ChapterProgress(Active);
  UpdateScenes(OpacityByScene, Active, Local);

  Scrim.classList.remove("IsCenter", "IsBottom");
  if (Active.dataset.scrim === "center") {
    Scrim.classList.add("IsCenter");
  } else if (Active.dataset.scrim === "bottom") {
    Scrim.classList.add("IsBottom");
  }

  GlowOrange.style.transform = `translate3d(${MouseX * 24}px, ${MouseY * 16}px, 0)`;
  GlowBlue.style.transform = `translate3d(${MouseX * -18}px, ${MouseY * -12}px, 0)`;
}

function OnMouseMove(Event) {
  MouseX = Event.clientX / window.innerWidth - 0.5;
  MouseY = Event.clientY / window.innerHeight - 0.5;
}

function BindForm() {
  CtaForm.addEventListener("submit", (Event) => {
    Event.preventDefault();
    CtaForm.hidden = true;
    CtaThanks.hidden = false;
  });
}

let FrameQueued = false;

function RequestUpdate() {
  if (FrameQueued) {
    return;
  }
  FrameQueued = true;
  requestAnimationFrame(() => {
    FrameQueued = false;
    UpdateStory();
  });
}

async function Start() {
  BuildDots();
  BindForm();
  window.addEventListener("mousemove", OnMouseMove, { passive: true });
  window.addEventListener("mousemove", RequestUpdate, { passive: true });
  window.addEventListener("scroll", RequestUpdate, { passive: true });
  window.addEventListener("resize", () => {
    ApplyImagePositions();
    RequestUpdate();
  });

  await PreloadImages();
  LoaderHint.textContent = "Ready";
  document.body.classList.add("IsReady");
  Loader.classList.add("IsGone");
  UpdateStory();
}

Start();
