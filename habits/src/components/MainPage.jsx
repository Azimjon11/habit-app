import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import Header from "./Header.jsx";
import "./MainPage.css";

function getDates(count) {
  const dates = [];
  for (let i = 0; i < count; i++) {
    const date = new Date();
    dates.push(new Date(date.setDate(date.getDate() - i)));
  }
  return dates;
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function MainPage() {
  const navigate = useNavigate();
  const dateRowRef = useRef(null);
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [habits, setHabits] = useState([]);
  const [habitName, setHabitName] = useState("");
  const [habitQuestion, setHabitQuestion] = useState("");
  const [habitUnits, setHabitUnits] = useState("");
  const [habitTarget, setHabitTarget] = useState("");
  const [frequency, setFrequency] = useState("everyDay");
  const [notes, setNotes] = useState("");
  const [visibleDateCount, setVisibleDateCount] = useState(0);
  const [habitType, setHabitType] = useState("yesOrNo");
  const token = localStorage.getItem("token") || null;
  const [userName, setUserName] = useState("");
  const [cardError, setCardError] = useState("");
  const [addingCell, setAddingCell] = useState(null);
  const [unitValue, setUnitValue] = useState("");
  const skipBlurCommit = useRef(false);
  const inputRef = useRef(false);
  const [isEditing, setIsEditing] = useState(false);
  const [color, setColor] = useState("#ffffff");
  useEffect(() => {
    const row = dateRowRef.current;
    if (!row) return;
    const observer = new ResizeObserver(([entry]) => {
      const count = Math.floor(entry.contentRect.width / 72);
      setVisibleDateCount((current) => (current === count ? current : count));
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  const dates = getDates(visibleDateCount);

  useEffect(() => {
    if (!token) return;

    async function loadUser() {
      try {
        const response = await fetch("/auth/me", {
          headers: { Authorization: token },
        });
        if (response.status === 401) {
          localStorage.removeItem("token");
          navigate("/register", { replace: true });
          return;
        }
        if (!response.ok) {
          throw new Error(`Failed to load user (${response.status})`);
        }
        const user = await response.json();
        setUserName(user.name);
      } catch (error) {
        console.error("Unable to load user:", error);
        setCardError("Could not load your account.");
      }
    }

    loadUser();
  }, [navigate, token]);

  useEffect(() => {
    if (!cardError) return;
    const timeoutId = setTimeout(() => setCardError(""), 2000);
    return () => clearTimeout(timeoutId);
  }, [cardError]);

  function getHabitName(e) {
    setHabitName(e.target.value);
  }
  function getHabitQuestion(e) {
    setHabitQuestion(e.target.value);
  }
  function getHabitUnits(e) {
    setHabitUnits(e.target.value);
  }
  function getHabitTarget(e) {
    setHabitTarget(e.target.value);
  }
  function getFrequency(e) {
    setFrequency(e.target.value);
  }
  function getNotes(e) {
    setNotes(e.target.value);
  }

  useEffect(() => {
    if (!token) return;

    async function getHabits() {
      try {
        const response = await fetch("/todos", {
          headers: { Authorization: token },
        });
        if (!response.ok) {
          throw new Error(`Failed to load habits (${response.status})`);
        }
        const habitsData = await response.json();
        setHabits(habitsData);
      } catch (error) {
        console.error("Unable to load habits:", error);
        setCardError("Could not load habits.");
      }
    }

    getHabits();
  }, [token]);

  async function save() {
    const name = (habitName ?? "").trim();
    const question = (habitQuestion ?? "").trim();
    const unit = (habitUnits ?? "").trim() || null;
    const habitNotes = (notes ?? "").trim();
    const target = Number(habitTarget);

    if (!name) {
      setCardError("Enter habit name");
      return;
    }
    if (habitType === "measurable" && !unit) {
      setCardError("Please enter unit");
      return;
    }
    if (
      habitType === "measurable" &&
      (!habitTarget || !Number.isFinite(target) || target <= 0)
    ) {
      setCardError("Please enter target");
      return;
    }
    try {
      const response = await fetch(
        editingHabitId ? `/todos/${editingHabitId}` : "/todos",
        {
          method: editingHabitId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: token,
          },
          body: JSON.stringify({
            type: habitType,
            name: name,
            question,
            unit: habitType === "measurable" ? unit : null,
            target: habitType === "measurable" ? target : null,
            frequency,
            notes: habitNotes,
            color,
          }),
        },
      );
      if (!response.ok) {
        throw new Error(
          `Failed to ${editingHabitId ? "update" : "create"} habit (${response.status})`,
        );
      }
      const { id } = await response.json();
      const updatedFields = {
        type: habitType,
        name,
        question,
        unit: habitType === "measurable" ? unit : null,
        target: habitType === "measurable" ? target : null,
        frequency,
        notes: habitNotes,
        color,
      };
      if (editingHabitId) {
        setHabits((curr) =>
          curr.map((habit) =>
            habit.id === editingHabitId
              ? { ...habit, ...updatedFields }
              : habit,
          ),
        );
      } else {
        setHabits((current) => [
          ...current,
          {
            id,
            ...updatedFields,
            entries: {},
          },
        ]);
      }
    } catch (error) {
      console.error("Unable to save habit:", error);
      return;
    }
    setHabitName("");
    setHabitQuestion("");
    setNotes("");
    setHabitTarget("");
    setHabitUnits("");
    setEditingHabitId(null);
    setColor("#ffffff");
  }
  function getCard() {}

  async function deleteHabit(id) {
    try {
      const response = await fetch(`/todos/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: token,
        },
      });
      if (!response.ok) {
        throw new Error(`Failed to delete, ${response.status}`);
      }
    } catch (err) {
      console.log(err);
      return;
    }
    setHabits((curr) => curr.filter((habit) => habit.id !== id));
  }
  function editHabit(id) {
    const editData = habits.find((habit) => habit.id === id);
    if (!editData) return;
    setEditingHabitId(id);
    setHabitType(editData.type);
    setHabitName(editData.name ?? "");
    setHabitQuestion(editData.question ?? "");
    setFrequency(editData.frequency ?? "everyDay");
    setNotes(editData.notes ?? "");
    setHabitUnits(editData.unit ?? "");
    setHabitTarget(editData.target ?? "");
    setColor(editData.color ?? "#ffffff");
  }
  async function finished(date, id) {
    // if(done)return
    if (!token) {
      setCardError("Sign in to record habit progress.");
      return;
    }

    const dateKey = getDateKey(date);
    const habit = habits.find((habit) => habit.id === id);
    const nextCompleted = !habit?.entries?.[dateKey]?.completed;
    try {
      const response = await fetch(`/todos/${id}/entries/${dateKey}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify({ completed: nextCompleted }),
      });
      if (!response.ok) {
        throw new Error(`Failed to save completion (${response.status})`);
      }

      setHabits(
        (current) =>
          current.map((habit) =>
            habit.id === id
              ? {
                  ...habit,
                  entries: {
                    ...habit.entries,
                    [dateKey]: { completed: nextCompleted, amount: null },
                  },
                }
              : habit,
          ),
        // setDone(true)
      );
    } catch (error) {
      console.error("Unable to save habit completion:", error);
      setCardError("Could not save this day's completion.");
    }
  }
  function addUnit(habitId, dateKey) {
    const cellKey = `${habitId}:${dateKey}`;
    if (addingCell === cellKey) {
      setAddingCell(null);
      setIsEditing(false);
      return;
    }

    const habit = habits.find((item) => item.id === habitId);
    const currentAmount = habit?.entries?.[dateKey]?.amount;
    setUnitValue(currentAmount == null ? "" : String(currentAmount));
    setIsEditing(true);
    setAddingCell(cellKey);
  }
  async function saveUnit(date, id) {
    const dateKey = getDateKey(date);
    const number = Number(unitValue.trim());
    if (unitValue.trim() === "" || !Number.isFinite(number) || number < 0) {
      setCardError("Enter a non-negative amount.");
      return;
    }

    try {
      const response = await fetch(`/todos/${id}/entries/${dateKey}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify({ amount: number }),
      });
      if (!response.ok) {
        throw new Error(`Failed to save amount (${response.status})`);
      }

      setHabits((current) =>
        current.map((habit) =>
          habit.id === id
            ? {
                ...habit,
                entries: {
                  ...habit.entries,
                  [dateKey]: { completed: null, amount: number },
                },
              }
            : habit,
        ),
      );
      setCardError("");
      setIsEditing(false);
      setAddingCell(null);
      setUnitValue("");
    } catch (error) {
      skipBlurCommit.current = false;
      console.error("Unable to save measurable habit amount:", error);
      setCardError("Could not save this day's amount.");
    }
  }
  return (
    <>
      <Header userName={userName} />
      <div className="containter">
        <div className="mini-header">
          <div>
            <h2>Habits</h2>
          </div>
          <div>
            <button onClick={getCard}>Create habit</button>
          </div>
        </div>
        <div className="card">
          <div className="colorDiv">
            <div>
              <span>
                <input
                  type="radio"
                  name="habitType"
                  checked={habitType === "measurable"}
                  id="measurable"
                  value="measurable"
                  onChange={(event) => setHabitType(event.target.value)}
                />
                <label htmlFor="measurable">Measurable Habit</label>
              </span>
              <span>
                <input
                  type="radio"
                  id="yesOrNo"
                  name="habitType"
                  value="yesOrNo"
                  checked={habitType === "yesOrNo"}
                  onChange={(e) => setHabitType(e.target.value)}
                />
                <label htmlFor="yesOrNo">Yes or No Habit</label>
              </span>
            </div>
            <div>
              <label htmlFor="name">Name</label>
              <input
                type="text"
                onChange={getHabitName}
                value={habitName}
                placeholder="name"
              />
            </div>
            <div>
              <input
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
            </div>
          </div>
          <label htmlFor="question">Question</label>
          <input
            type="text"
            onChange={getHabitQuestion}
            value={habitQuestion}
            placeholder="e.g. How many pages did you read today?"
          />
          {habitType === "measurable" ? (
            <>
              <label htmlFor="unit">Unit</label>
              <input
                type="text"
                placeholder="e.g. pages"
                onChange={getHabitUnits}
                value={habitUnits}
              />
            </>
          ) : (
            <></>
          )}

          <div className="targetDiv">
            {habitType === "measurable" ? (
              <div>
                <label htmlFor="target">Target</label>
                <input
                  type="number"
                  placeholder="e.g. 15 pages"
                  onChange={getHabitTarget}
                  value={habitTarget}
                />
              </div>
            ) : (
              <></>
            )}

            <div>
              <label htmlFor="frequency">Frequency</label>
              <select
                name="frequency"
                id="frequency"
                value={frequency}
                onChange={getFrequency}
              >
                <option value="everyDay">Every day</option>
                <option value="everyWeek">Every week</option>
                <option value="everyMonth">Every month</option>
              </select>
            </div>
          </div>
          <label htmlFor="notes">Notes</label>
          <input
            type="text"
            name="notes"
            id="notes"
            onChange={getNotes}
            value={notes}
            placeholder="optional"
          />
          <p>{cardError}</p>
          <button onClick={save}>Save</button>
        </div>

        <table>
          <thead ref={dateRowRef}>
            <tr>
              <th>Habits</th>
              <th>Actions</th>
              {dates.map((date) => {
                const weekdays = [
                  "Sun",
                  "Mon",
                  "Tue",
                  "Wed",
                  "Thu",
                  "Fri",
                  "Sat",
                ];
                return (
                  <th key={date.toISOString()}>
                    <div>{weekdays[date.getDay()]}</div>
                    <div>{date.getDate()}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {habits.map((habit) => (
              <tr key={habit.id}>
                <td
                  className="firstColumn"
                  style={{ backgroundColor: habit.color ?? "#ffffff" }}
                >
                  <strong>{habit.name}</strong>
                  {habit.question ? <div>{habit.question}</div> : <></>}
                  <details>
                    <summary>Notes</summary>
                    {habit.notes ? <p>{habit.notes}</p> : <></>}
                  </details>
                </td>
                <td>
                  <button onClick={() => deleteHabit(habit.id)}>Delete</button>{" "}
                  <button onClick={() => editHabit(habit.id)}>Edit</button>
                </td>

                {dates.map((date) => (
                  <td key={getDateKey(date)}>
                    {habit.type === "measurable" ? (
                      <>
                        {/* <p>{habit.entries?.[getDateKey(date)]?.amount ?? 0}</p> */}
                        {/* {habit.unit ? <p>{habit.unit}</p> : <></>} */}
                        {addingCell === `${habit.id}:${getDateKey(date)}` &&
                          isEditing && (
                            <input
                              ref={inputRef}
                              type="number"
                              min="0"
                              onChange={(event) =>
                                setUnitValue(event.target.value)
                              }
                              onBlur={() => {
                                if (skipBlurCommit.current) {
                                  skipBlurCommit.current = false;
                                  return;
                                }
                                saveUnit(date, habit.id);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  skipBlurCommit.current = true;
                                  void saveUnit(date, habit.id);
                                }
                                if (event.key === "Escape") {
                                  skipBlurCommit.current = true;
                                  setIsEditing(false);
                                  setAddingCell(null);
                                  setUnitValue("");
                                }
                              }}
                              value={unitValue}
                            />
                          )}
                        <button
                          aria-label={`Progress for ${date.toDateString()}, ${habit.name}`}
                          className={`${addingCell === `${habit.id}:${getDateKey(date)}` && isEditing ? "noBtn" : "btn"}`}
                          onClick={() => addUnit(habit.id, getDateKey(date))}
                        >
                          {/* {habit.entries?.[getDateKey(date)]?.amount == null
                            ? "Add"
                            : "Edit"} */}
                          {/* <p>{habit.entries?.[getDateKey(date)]?.amount ?? 0}</p> */}
                          {/* {habit.unit ? <p>{habit.unit}</p> : <></>} */}
                          {habit.entries?.[getDateKey(date)]?.amount &&
                          habit.unit
                            ? `${habit.entries?.[getDateKey(date)]?.amount} ${habit.unit}`
                            : "-"}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Mark ${habit.name} complete on ${getDateKey(date)}`}
                        onClick={() => finished(date, habit.id)}
                      >
                        {habit.entries?.[getDateKey(date)]?.completed
                          ? "Done"
                          : "Mark done"}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
