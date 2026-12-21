import { useId } from "react";

export function Gift() {
  const id = useId();
  const paint = (name: string) => "url(#" + id + name + ")";
  return (
    <svg className="gift-object" aria-hidden="true" viewBox="0 0 360 315">
      <defs>
        <linearGradient id={id + "box"} x2="1" y2="0.8">
          <stop stopColor="#fff9ec" />
          <stop offset=".6" stopColor="var(--wrap)" />
          <stop offset="1" stopColor="var(--shade)" />
        </linearGradient>
        <linearGradient id={id + "side"} x2="1" y2=".3">
          <stop stopColor="var(--shade)" />
          <stop offset="1" stopColor="var(--wrap)" />
        </linearGradient>
        <linearGradient id={id + "ribbon"}>
          <stop stopColor="var(--wine)" />
          <stop offset=".17" stopColor="var(--silk)" />
          <stop offset=".42" stopColor="var(--shine)" />
          <stop offset=".68" stopColor="var(--silk)" />
          <stop offset="1" stopColor="var(--wine)" />
        </linearGradient>
        <linearGradient id={id + "bow"} x2=".22" y2="1">
          <stop stopColor="var(--wine)" />
          <stop offset=".28" stopColor="var(--shine)" />
          <stop offset=".58" stopColor="var(--silk)" />
          <stop offset="1" stopColor="var(--wine)" />
        </linearGradient>
        <pattern
          id={id + "foil"}
          width="30"
          height="31"
          patternUnits="userSpaceOnUse"
          patternTransform="skewY(5)"
        >
          <path d="M7 2q0 5 4 6-4 0-4 6 0-6-4-6 4-1 4-6" fill="#bb8742" />
          <circle cx="22" cy="23" r="1.4" fill="#fff7d1" />
        </pattern>
        <radialGradient id={id + "shadow"}>
          <stop stopColor="#411a17" stopOpacity=".4" />
          <stop offset="1" stopColor="#411a17" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="182" cy="273" rx="176" ry="34" fill={paint("shadow")} />
      <g className="box-body">
        <path fill={paint("box")} d="M49 108l182 17v157L49 262Z" />
        <path
          fill={paint("foil")}
          opacity=".68"
          d="M49 108l182 17v157L49 262Z"
        />
        <path fill={paint("side")} d="M231 125l80-24v149l-80 32Z" />
        <path fill={paint("ribbon")} d="M123 119l36 4v151l-36-4Z" />
        <path fill={paint("ribbon")} d="M266 108l19-7v159l-19 8Z" />
        <path
          fill="#541904"
          opacity=".23"
          d="M49 119l182 18 80-30v15l-80 27-182-20Z"
        />
      </g>
      <g className="gift-lid">
        <path fill="#fff1d9" d="M40 91l84-24 196 11-85 31Z" />
        <path fill={paint("box")} d="M40 91l195 17v35L40 123Z" />
        <path fill={paint("side")} d="M235 108l85-30v32l-85 33Z" />
        <path fill={paint("ribbon")} d="M119 98l39 3v34l-39-4Z" />
        <path fill={paint("bow")} d="M119 98l86-27 39 3-86 27Z" />
        <path fill={paint("ribbon")} d="M270 96l21-8v32l-21 8Z" />
        <path fill={paint("bow")} d="M270 96L72 82l21-6 198 12Z" />
        <g className="loop-left">
          <path
            fill={paint("bow")}
            d="M182 86C144 5 75 18 84 56c7 32 51 31 98 30Z"
          />
          <path fill="var(--wine)" d="M171 82C126 53 80 44 96 64q15 20 75 18" />
          <path
            fill={paint("ribbon")}
            d="M177 82C98 71 106 148 66 144l16 11-9 17c60-4 33-77 104-80Z"
          />
        </g>
        <g className="loop-right">
          <path
            fill={paint("bow")}
            d="M179 85C216 8 296 14 273 61q-14 29-94 24Z"
          />
          <path fill="var(--wine)" d="M190 82q76-46 75-23-10 22-75 23" />
          <path
            fill={paint("ribbon")}
            d="M185 80C250 62 216 146 257 151l-10 13 5 15C186 165 243 98 185 91Z"
          />
        </g>
        <rect
          x="164"
          y="66"
          width="34"
          height="29"
          rx="9"
          fill={paint("ribbon")}
          transform="rotate(-7 180 80)"
        />
      </g>
    </svg>
  );
}

export function Cake() {
  const id = useId();
  return (
    <svg className="cake-object" viewBox="0 0 340 310" aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#bc795d" />
          <stop offset=".2" stopColor="#ffdfae" />
          <stop offset=".46" stopColor="#fff2dc" />
          <stop offset=".8" stopColor="#f1c593" />
          <stop offset="1" stopColor="#ba7153" />
        </linearGradient>
        <radialGradient id={id + "glow"}>
          <stop stopColor="#fff7a7" />
          <stop offset=".4" stopColor="#ffbe43" stopOpacity=".52" />
          <stop offset="1" stopColor="#ffaf35" stopOpacity="0" />
        </radialGradient>
        <pattern
          id={id + "stick"}
          width="20"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <rect width="20" height="18" fill="#fff2db" />
          <path stroke="var(--silk)" strokeWidth="8" d="M0 18L20 0" />
        </pattern>
      </defs>
      <ellipse
        cx="170"
        cy="264"
        rx="158"
        ry="32"
        fill="#5d321c"
        opacity=".17"
      />
      <ellipse cx="170" cy="255" rx="156" ry="33" fill="#bd8d51" />
      <ellipse cx="170" cy="250" rx="156" ry="33" fill="#fff4da" />
      <path
        d="M47 150H293V243C293 282 47 282 47 243Z"
        fill={"url(#" + id + ")"}
      />
      {[188, 227].map((y) => (
        <path
          key={y}
          d={"M47 " + y + "q123 54 246 0"}
          stroke="#b54341"
          opacity=".75"
          fill="none"
          strokeWidth="8"
        />
      ))}
      <path
        fill="var(--frost)"
        d="M46 151C46 108 294 108 294 151v37q-10 16-18 0t-22 4v20q-11 21-21 0v-12q-8-13-19-1t-23 1q-14-12-20 3v13q-10 20-21 0v-18q-9-10-19 2t-22-4q-8-15-18-2v14q-11 19-21-3v-21q-6-13-11 0t-13-8Z"
      />
      <ellipse cx="170" cy="147" rx="124" ry="29" fill="#fff5e0" />
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i * Math.PI) / 9;
        return (
          <g
            key={i}
            transform={
              "translate(" +
              (170 + 110 * Math.cos(a)).toFixed(3) +
              " " +
              (147 + 24 * Math.sin(a)).toFixed(3) +
              ")"
            }
          >
            <path
              fill="#fae0b9"
              d="M-12 0q-1-7 7-10l6-9q0 6 8 9Q20 5 0 6Q-9 6-12 0"
            />
            <path fill="#fff8ee" d="M-10 1q1-9 12-17Q-7 3 4 4Q-5 6-10 1" />
            {i % 3 === 0 && <circle cy="-12" r="8" fill="#ad2845" />}
          </g>
        );
      })}
      <rect
        x="162"
        y="68"
        width="16"
        height="80"
        rx="3"
        fill={"url(#" + id + "stick)"}
      />
      <path d="M170 69v-9" stroke="#593732" strokeWidth="3" />
      <g className="fire">
        <circle cx="170" cy="46" r="72" fill={"url(#" + id + "glow)"} />
        <path d="M171 19c4 23 17 38 0 43-21-5-4-27 0-43" fill="#ff9e23" />
        <path d="M171 35q14 25-1 27-9-6 1-27" fill="#fffde2" />
      </g>
    </svg>
  );
}
