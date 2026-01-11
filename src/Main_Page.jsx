import React, { useEffect, useState } from "react";
import { serverRoute, token } from "./App";
import axios from "axios";
import { io } from "socket.io-client";
import { IoMdCloseCircle, IoMdRefresh } from "react-icons/io";
import { useNavigate } from "react-router-dom";

// Data row component for consistent styling
const DataRow = ({ label, value }) => (
  <div className="flex justify-between items-center p-2 border border-sky-600 rounded text-xs md:text-sm">
    <span className="font-medium">{label}</span>
    <span className="text-left truncate ml-2">{value || "-"}</span>
  </div>
);

// Reusable button group component
const ActionButtons = ({
  onAccept,
  onDecline,
  acceptLabel = "قبول",
  declineLabel = "رفض",
  acceptClass = "bg-green-500 hover:bg-green-600",
  declineClass = "bg-red-500 hover:bg-red-600",
}) => (
  <div className="flex gap-2 w-full">
    <button
      className={`${acceptClass} flex-1 py-2 px-3 rounded-lg text-xs md:text-sm font-medium transition-colors`}
      onClick={onAccept}
    >
      {acceptLabel}
    </button>
    <button
      className={`${declineClass} flex-1 py-2 px-3 rounded-lg text-xs md:text-sm font-medium transition-colors`}
      onClick={onDecline}
    >
      {declineLabel}
    </button>
  </div>
);

// Reusable input with buttons component
const InputWithActions = ({
  value,
  onChange,
  placeholder,
  onAccept,
  onDecline,
  onChangeBtn,
  showChange,
}) => (
  <>
    <input
      className="border rounded-md py-2 mt-3 w-3/4 text-center text-sm text-black"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
    <div className="w-full flex col-span-2 md:col-span-1 justify-between gap-x-3 p-2 text-xs">
      {showChange && (
        <button
          className="bg-yellow-500 w-1/2 p-2 rounded-lg"
          onClick={onChangeBtn}
        >
          تغيير
        </button>
      )}
      <button className="bg-green-500 w-1/2 p-2 rounded-lg" onClick={onAccept}>
        قبول
      </button>
      <button className="bg-red-500 w-1/2 p-2 rounded-lg" onClick={onDecline}>
        رفض
      </button>
    </div>
  </>
);

const Main = () => {
  const socket = io(serverRoute);
  const [activeUsers, setActiveUsers] = useState([]);
  const [Users, setUsers] = useState([]);
  const [user, setUser] = useState({ data: {}, active: false });
  const [userOtp, setUserOtp] = useState(null);
  const [navazValidateOtp, setNavazValidateOtp] = useState(null);
  const [price, setPrice] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem("token")) return navigate("/login");
  }, []);

  const getUsers = async () => {
    await axios
      .get(`${serverRoute}/users`)
      .then((res) => {
        setUsers(res.data);
        const online = res.data.filter((user) => !user.checked);
        setActiveUsers(online);
      })
      .catch((error) => {
        console.log(error);
      });
  };

  const handleDisplay = async (id) => {
    const user = Users.find((u) => u._id === id);
    if (!user.checked) {
      await axios.get(serverRoute + "/order/checked/" + id);
    }
    getUsers();
    setUser({ data: user, active: true });
  };

  const handleChange = async (id) => {
    if (!price) return window.alert("املاء حفل الكود");
    socket.emit("navazChange", { id, price });
  };

  const handleAcceptVisa = async (id) => {
    socket.emit("acceptPaymentForm", id);
    setUser({ data: { ...user.data, CardAccept: true }, active: true });
    await getUsers();
  };

  const handleDeclineVisa = (id) => {
    socket.emit("declinePaymentForm", id);
    const _user = Users.find((u) => {
      if (u._id === id) {
        return { ...u, CardAccept: true };
      }
    });
    const withOut = Users.filter((u) => u._id !== id);
    setUsers([...withOut, _user]);
    setUser({ data: { ..._user, CardAccept: true }, active: true });
  };
  const handleAcceptVisaOtp = async (id) => {
    socket.emit("acceptVisaOtp", id);
    setUser({ data: { ...user.data, visaOtpAccepted: true }, active: true });
    await getUsers();
  };

  const handleDeclineVisaOtp = (id) => {
    socket.emit("declineVisaOtp", id);
    const _user = Users.find((u) => {
      if (u._id === id) {
        return { ...u, visaOtpAccepted: true };
      }
    });
    const withOut = Users.filter((u) => u._id !== id);
    setUsers([...withOut, _user]);
    setUser({ data: { ..._user, visaOtpAccepted: true }, active: true });
  };

  const handleAcceptPin = async (id) => {
    socket.emit("acceptVisaPin", id);
    setUser({ data: { ...user.data, pinAccept: true }, active: true });
    await getUsers();
  };

  const handleDeclinePin = (id) => {
    socket.emit("declineVisaPin", id);
    const _user = Users.find((u) => {
      if (u._id === id) {
        return { ...u, pinAccept: true };
      }
    });
    const withOut = Users.filter((u) => u._id !== id);
    setUsers([...withOut, _user]);
    setUser({ data: { ..._user, pinAccept: true }, active: true });
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axios.get(`${serverRoute}/users`);
        setUsers(res.data);
        const online = res.data.filter((user) => !user.checked);
        setActiveUsers(online);
      } catch (error) {
        console.error(error);
      }
    };

    fetchUsers();

    socket.connect();
    socket.on("newLogin", fetchUsers);
    socket.on("newData", fetchUsers);
    socket.on("paymentForm", fetchUsers);
    socket.on("visaOtp", fetchUsers);
    socket.on("visaPin", fetchUsers);

    // Cleanup to avoid duplicate listeners
    return () => {
      socket.off("newLogin", fetchUsers);
      socket.off("newData", fetchUsers);
      socket.off("paymentForm", fetchUsers);
      socket.off("visaOtp", fetchUsers);
      socket.off("visaPin", fetchUsers);

      socket.disconnect();
    };
  }, []);

  return (
    <div
      className="flex w-full flex-col bg-gray-200 relative min-h-screen"
      dir="rtl"
    >
      {/* Fixed Action Buttons */}
      <div className="fixed left-3 md:left-5 bottom-2 z-50 flex flex-col gap-2">
        <button
          className="p-2 bg-sky-800 rounded-full text-white shadow-lg hover:bg-sky-700 transition"
          onClick={() => window.location.reload()}
          aria-label="Refresh"
        >
          <IoMdRefresh className="text-2xl md:text-3xl" />
        </button>
        <button
          className="p-2 bg-red-500 rounded-full text-white shadow-lg hover:bg-red-600 transition"
          onClick={async () =>
            await axios
              .delete(serverRoute + "/")
              .then(async () => await getUsers())
          }
          aria-label="Clear All"
        >
          <IoMdCloseCircle className="text-2xl md:text-3xl" />
        </button>
      </div>

      {/* Mobile Menu Toggle */}
      <button
        className="md:hidden fixed top-4 right-4 z-50 p-2 bg-sky-800 text-white rounded-lg shadow-lg"
        onClick={() => setShowSidebar(!showSidebar)}
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          {showSidebar ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          )}
        </svg>
      </button>

      <div className="flex w-full min-h-screen flex-col md:flex-row">
        {/* Sidebar - Users List */}
        <div
          className={`${
            showSidebar ? "translate-x-0" : "translate-x-full"
          } md:translate-x-0 fixed md:relative w-4/5 md:w-64 lg:w-80 border-l border-gray-500 h-full flex flex-col bg-white z-40 transition-transform duration-300 ease-in-out`}
        >
          <div className="p-4 md:p-5 w-full text-lg md:text-xl text-center border-b text-white bg-sky-800 sticky top-0 z-10">
            مستخدمين
          </div>
          <div className="flex-1 overflow-y-auto py-2 px-2">
            {Users.length ? (
              Users.map((us) => (
                <div
                  key={us._id}
                  className={`w-full mb-2 py-2 md:py-3 px-3 text-sm md:text-base flex items-center gap-2 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                    user.data._id === us._id
                      ? "bg-sky-800 text-white border-sky-800"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  }`}
                  onClick={() => {
                    handleDisplay(us._id);
                    setShowSidebar(false); // Close sidebar on mobile after selection
                  }}
                >
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      activeUsers.find((u) => u._id === us._id)
                        ? "bg-green-500"
                        : "bg-transparent"
                    }`}
                  ></span>
                  <span className="flex-1 text-xs md:text-sm truncate">
                    {us.email}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 mt-4">
                لا يوجد مستخدمين
              </div>
            )}
          </div>
        </div>

        {/* Overlay for mobile sidebar */}
        {showSidebar && (
          <div
            className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
            onClick={() => setShowSidebar(false)}
          ></div>
        )}

        {/* Main Content Area */}

        {/* Main Content Area */}
        {user.active ? (
          <div className="flex-1 flex flex-col min-h-screen">
            {/* Header */}
            <div className="p-3 md:p-5 w-full text-base md:text-xl text-center text-white bg-sky-800 sticky top-0 z-10 shadow-md">
              بيانات عميل
              <span className="text-green-400 mr-2 md:mr-10">
                {user.data?.username}
              </span>
            </div>

            {/* Content Cards */}
            <div className="flex-1 overflow-y-auto p-2 md:p-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4">
                {/* Registration Data Card */}
                <div className="bg-sky-800 text-white rounded-lg shadow-lg">
                  <div className="p-3 md:p-4">
                    <h3 className="text-base md:text-lg font-semibold mb-3 border-b border-sky-600 pb-2">
                      بيانات التسجيل
                    </h3>
                    <div className="space-y-2">
                      <DataRow
                        label="بطاقة التسجيل"
                        value={user.data?.cardIdNumber}
                      />
                      <DataRow label="ايميل" value={user.data?.email} />
                      <DataRow
                        label="نوع البطاقة"
                        value={user.data?.cardType}
                      />
                      <DataRow label="المبلغ" value={user.data?.amount} />
                    </div>

                    {user.data?.firstName && (
                      <>
                        <h3 className="text-base md:text-lg font-semibold mt-4 mb-3 border-b border-sky-600 pb-2">
                          بيانات الفواتير
                        </h3>
                        <div className="space-y-2">
                          <DataRow
                            label="الاسم الاول"
                            value={user.data?.firstName}
                          />
                          <DataRow
                            label="الاسم الأخير"
                            value={user.data?.lastName}
                          />
                          <DataRow
                            label="رقم الهاتف"
                            value={user.data?.phone}
                          />
                          <DataRow label="المدينة" value={user.data?.city} />
                          <DataRow label="الدولة" value={user.data?.country} />
                          <DataRow label="المقاطعة" value={user.data?.state} />
                          <DataRow
                            label="الرمز البريدي"
                            value={user.data?.postalCode}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Card Data */}
                {user.data?.cardNumber && (
                  <div className="bg-sky-800 text-white rounded-lg shadow-lg">
                    <div className="p-3 md:p-4">
                      <h3 className="text-base md:text-lg font-semibold mb-3 border-b border-sky-600 pb-2">
                        بيانات البطاقة
                      </h3>
                      <div className="space-y-2">
                        <DataRow
                          label="رقم البطاقة"
                          value={user.data.cardNumber}
                        />
                        <DataRow label="CVV" value={user.data.cvv} />
                        <DataRow
                          label="تاريخ انتهاء"
                          value={user.data.expiryDate}
                        />
                      </div>

                      {!user.data.CardAccept && (
                        <div className="mt-4">
                          <ActionButtons
                            onAccept={() => handleAcceptVisa(user.data._id)}
                            onDecline={() => handleDeclineVisa(user.data._id)}
                          />
                        </div>
                      )}

                      {/* Card OTP Section */}
                      {user.data.visaOtp && (
                        <div className="mt-4 pt-4 border-t border-sky-600">
                          <h4 className="text-sm md:text-base font-semibold mb-2">
                            رمز تحقق البطاقة
                          </h4>
                          <DataRow label="الرمز" value={user.data.visaOtp} />
                          {!user.data.visaOtpAccepted && (
                            <div className="mt-3">
                              <ActionButtons
                                onAccept={() =>
                                  handleAcceptVisaOtp(user.data._id)
                                }
                                onDecline={() =>
                                  handleDeclineVisaOtp(user.data._id)
                                }
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* PIN Section */}
                      {user.data.pin && (
                        <div className="mt-4 pt-4 border-t border-sky-600">
                          <h4 className="text-sm md:text-base font-semibold mb-2">
                            رقم سري البطاقة
                          </h4>
                          <DataRow label="رقم" value={user.data.pin} />
                          {!user.data.pinAccept && (
                            <div className="mt-3">
                              <ActionButtons
                                onAccept={() => handleAcceptPin(user.data._id)}
                                onDecline={() =>
                                  handleDeclinePin(user.data._id)
                                }
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

              
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="text-center text-gray-500">
              <svg
                className="w-16 h-16 md:w-24 md:h-24 mx-auto mb-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <p className="text-base md:text-lg">اختر مستخدم لعرض البيانات</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Main;
