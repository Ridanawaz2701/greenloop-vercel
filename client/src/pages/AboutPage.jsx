export default function AboutPage() {
  return (
    <article className="prose">
      <h1>About GreenLoop</h1>
      <p><b>The problem.</b> Many households and small shops sort their recyclables but have no easy way to hand them over. Collection points are far away, schedules are unclear, and nobody knows whether their glass or e-waste will even be accepted.</p>
      <p><b>What GreenLoop does.</b> Residents see this week's collection slots per zone, check which materials each slot accepts, and book a pickup with an estimated weight. A coordinator confirms each request and marks it collected, and the resident can follow its status.</p>
      <h2>Rules the server enforces</h2>
      <ul>
        <li>A slot has a limited number of places; the last place can only be taken by one person.</li>
        <li>A slot only takes the materials it lists, and each request has a maximum weight.</li>
        <li>One phone number cannot book the same slot twice, or two slots on the same day.</li>
        <li>Only the owner edits or cancels a request (and only while it is pending). Only coordinators confirm, reject or complete requests and manage slots.</li>
      </ul>
      <h2>Credit estimate</h2>
      <p>The weight is split evenly across the chosen materials and multiplied by each material's rate per kg (for example paper Rs 40, plastic Rs 60, metal Rs 120). It is an estimate shown to motivate sorting, not a payment promise.</p>
      <h2>Stages of this project</h2>
      <p>Assignment 1 was the static interface, Assignment 2 the PHP and SQLite version, and Assignment 3 (this app) is the MERN version with accounts, roles and a coordinator dashboard.</p>
    </article>
  );
}
